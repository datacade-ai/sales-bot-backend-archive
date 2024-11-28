import {PubSub, Message} from '@google-cloud/pubsub';
import { Inject, Injectable } from '@nestjs/common';
import { Logger,forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';
import { GmailHistoryProvider } from './history.service';
import { InputHistoryDto } from './dto/inputHistory.dto';
import { EmailStorage } from '../meassage-storage/emailStorage.service';
import { EmailSentRecDto } from '../meassage-storage/dto/emailSentRec.dto';
import { gmail_v1 } from 'googleapis';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { EmailThreads } from '../meassage-storage/entities/emailThread.entity';
import { LeadRepliedDto } from 'src/modules/lead-management/dto/lead-replied.dto';
import { BOUNCED_EMAIL_SENDER } from 'src/common/constants';
import { MailServiceFactory } from '../mail-service-factory';

@Injectable()
export class GCloudProvider{
    private readonly pubsub: PubSub;
    private readonly logger = new Logger(GCloudProvider.name);

    constructor(
        @Inject(ConfigService)
        private readonly configService: ConfigService,

        @Inject(forwardRef(() => MailService))
        private readonly mailService: MailService,

        @Inject(GmailHistoryProvider)
        private readonly history: GmailHistoryProvider,

        @Inject(forwardRef(() => EmailStorage))
        private readonly emailStorage: EmailStorage,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,

        private readonly mailServiceFactory: MailServiceFactory 
    ){
        this.logger.log('Connecting to google cloud');
        this.pubsub = new PubSub({
            keyFilename: this.configService.get('GCP_CREDENTIALS')
        });
        this.logger.log('Authenticated pubsub client created');
        this.startMessageProcessing();
        this.logger.log('Message processing started');
    }

    private async startMessageProcessing() {
        const subscriptionName = this.configService.get("GCP_SUBSCRIPTION");
        const subscription = this.pubsub.subscription(subscriptionName,{
          flowControl: {
            maxMessages: 1,
            allowExcessMessages: false,
            maxExtensionMinutes: 10

          }
        });
        
        subscription.setMaxListeners(10);
        subscription.on('message', this.messageHandler.bind(this));
        subscription.on('error', (error) => {
            this.logger.error('Error in subscription:', error);
        });
    }


    async messageHandler(message: Message) {
        try {

          // Add 10 second delay
          await new Promise(resolve => setTimeout(resolve, 3000));

          const messageData: InputHistoryDto = JSON.parse(message.data.toString());
          const mailboxAccount = await this.mailService.findMailboxByEmail(messageData.emailAddress);
          this.logger.debug(`Processing history ${JSON.stringify(messageData)}`);

          const history = await this.history.getOrCreate(messageData);
          
          this.logger.debug(`Existing History in DB: ${JSON.stringify(history)}`);

          const gmailService = this.mailServiceFactory.getMailServiceProvider(mailboxAccount);
          const historyInfo = await gmailService.getHistoryByHistoryId(history.historyId.toString());

          this.history.commitHistory(messageData);
                    
          if (historyInfo.length === 0) {
            return;
          } else {
            historyInfo.forEach(async (history:gmail_v1.Schema$HistoryMessageAdded) => {
              let thread:EmailThreads;
              thread = await this.emailStorage.getThread(history.message.threadId);
              
              if (!thread){
                thread = await this.emailStorage.getThreadByEmails(messageData.emailAddress,history.message.from);
              }

              if(!thread){
                this.logger.debug(`email received from ${history.message.from} but it was ignores since the thread id did not exist in the database`);
                return;
              }

              const threadId = thread.threadId;
              
              if(history.message.labelIds.includes('SENT')){
                
                const emailSentRec:EmailSentRecDto = {
                  messageId: history.message.id,
                  threadId: threadId,
                  s3Location: null,
                  body: history.message.body,
                  isIncoming: false
                };
                
                const sentRec = await this.emailStorage.createSentRec(emailSentRec, history.message.subject );
                
                this.logger.debug(sentRec);
                this.logger.debug(`Email sent to ${history.message.to}`);
                
                return;

              } else if (history.message.labelIds.includes('INBOX')) {
                
                const emailSentRec:EmailSentRecDto = {
                  messageId: history.message.id,
                  threadId: threadId,
                  s3Location: null,
                  body: history.message.body,
                  isIncoming: true
                };
                
                this.logger.debug(`Email received from ${history.message.from}`); 
                const sentRec = await this.emailStorage.createSentRec(emailSentRec, history.message.from );
                this.logger.debug(sentRec);
                this.eventEmitter.emit(Events.CANCEL_FOLLOWUP, thread.generatedMessage.id); 

                const payload:LeadRepliedDto = {
                  generatedMessageId: thread.generatedMessage.id,
                  subject: history.message.subject
                }
                if( history.message.from !== BOUNCED_EMAIL_SENDER ){
                  this.eventEmitter.emit(Events.RECIEVED_NOTIFICATION, payload );
                }

                return;
              }
            });
            this.logger.debug('History received');
          }
        } catch (error) {
          this.logger.error(`Error processing message: ${error.message}`);
        } finally {
          message.ack();
        }
    }
}
