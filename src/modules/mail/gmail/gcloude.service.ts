import {PubSub, Message} from '@google-cloud/pubsub';
import creds from '../credentials/gcloude-cred.json'
import { Inject, Injectable } from '@nestjs/common';
import { Logger,forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GmailService } from './gmail.service';
import { MailService } from '../mail.service';
import { writeFile } from 'fs';
import { GmailHistoryProvider } from './history.service';
import { InputHistoryDto } from './dto/inputHistory.dto';

@Injectable()
export class GCloudProvider{
    private readonly pubsub: PubSub;
    private readonly logger = new Logger(GCloudProvider.name);

    constructor(
        @Inject(ConfigService)
        private readonly configService: ConfigService,

        @Inject(GmailService)
        private readonly gmailService: GmailService,

        @Inject(forwardRef(() => MailService))
        private readonly mailService: MailService,

        @Inject(GmailHistoryProvider)
        private readonly history: GmailHistoryProvider
    ){
        this.logger.log('Connecting to google cloud');
        this.pubsub = new PubSub({
            keyFilename: this.configService.get('GCP_CREDENTIALS')
        });
        this.logger.log('Authenticated pubsub client created');
        this.pullMessages();
        setInterval(this.pullMessages.bind(this), 10_000);
        this.logger.log('Messages listening to all client notifications');
    }

    async pullMessages(){
        const subscriptionName = 'REDACTED';
        const subscription = this.pubsub.subscription(subscriptionName);
        const messages = subscription.addListener('message', this.messageHandler.bind(this));
        
        setTimeout(() => {
            messages.removeListener('message', this.messageHandler.bind(this));
        },5000)

        return messages;
    }

    async messageHandler(message: Message) {
        
        const message_data:InputHistoryDto = JSON.parse(message.data.toString());
        const mailboxAccount = await this.mailService.findMailboxByEmail(message_data.emailAddress);
        
        console.log("message_data: ",message_data);
        const history = await this.history.createHistory(message_data);

        await this.gmailService.setCredentials(mailboxAccount.id.toString());
        const historyInfo = await this.gmailService.getHistoryByHistoryId(history.historyId.toString());
        
        if(!historyInfo.history){
            message.ack();
            console.log(historyInfo)
            console.log('No history found');
            return;
        }

        writeFile('history.json', JSON.stringify(historyInfo),()=>{});
        console.log('History received: ',historyInfo);
        console.log("")
        message.ack();
    }
}
