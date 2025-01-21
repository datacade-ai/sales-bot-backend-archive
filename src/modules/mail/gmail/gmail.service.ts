import { Injectable } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { gmail_v1, google } from 'googleapis';
import { EmailFormat, IEmailSentResponse, IEmailServerAPI } from '../interfaces/EmailServerAPI.interface';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailboxAccount } from '../entities/mailboxAccount.entity';
import { createMimeMessage } from 'mimetext';
import { MailboxStatus } from '../dto/mailbox-status.dto';
import { Events } from 'src/events/events.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UpdateMailboxDto } from '../dto/update-mailbox.dto';

@Injectable()
export class GmailService implements IEmailServerAPI {
  private oauth2Client: OAuth2Client;
  private logger = new Logger(GmailService.name);
  private mailboxAccount: MailboxAccount
  private environment: string

  constructor(
    private readonly configService: ConfigService,
    private readonly eventEmitter: EventEmitter2,
    mailboxAccount: MailboxAccount
  ) {
    this.logger.debug('GmailService constructor');
    this.oauth2Client = new google.auth.OAuth2(
      configService.get('GOOGLE_OAUTH_CLIENT_ID'),
      configService.get('GOOGLE_OAUTH_CLIENT_SECRET'),
      configService.get('GOOGLE_OAUTH_REDIRECT_URIS'),
    );

    this.mailboxAccount = mailboxAccount;

    // Remove any existing token listeners before adding a new one
    this.oauth2Client.removeAllListeners('tokens');
    
    this.oauth2Client.setCredentials({
      access_token: mailboxAccount.accessToken,
      refresh_token: mailboxAccount.refreshToken,
    });
    
    // Add new token listener
    this.oauth2Client.on('tokens', (tokens) => {
      this.logger.debug('Gmail Tokens are refreshed');

      const updateMailboxDto:UpdateMailboxDto = {
        id: this.mailboxAccount.id,
        mailboxAccountUpdate: {
          accessToken: tokens.access_token,
         ...( tokens.refresh_token && { refreshToken: tokens.refresh_token })
        }
      }

      this.eventEmitter.emit(Events.UPDATE_MAILBOX,updateMailboxDto)  
    });

    this.environment = configService.get('SENTRY_ENVIRONMENT','local');
  }

  async sendEmail(to: string, subject: string, message: string, threadId?: string): Promise<IEmailSentResponse> {
    let label:gmail_v1.Schema$Label;
    if (['local','development','stage'].includes( this.environment )) {
        to = "redacted@example.invalid"
    }

    this.logger.debug(`Sending email to: ${to}`);
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    try {

      label = await this.getOrCreateLabel();

    } catch (error) {
      
      this.logger.error('Error ensuring valid tokens:', error);

      const updateMailboxDto:UpdateMailboxDto = {
        id: this.mailboxAccount.id,
        mailboxAccountUpdate: {
          status: MailboxStatus.DISCONNECTED
        }
      }

      this.eventEmitter.emit(Events.UPDATE_MAILBOX,updateMailboxDto)
      throw new Error('Failed to ensure valid tokens');

    }
    const raw = await this.createEmail(to, subject, message, threadId);
    const res = await gmail.users.messages.send({
      userId: 'REDACTED',
      requestBody: {
        raw: raw,
        threadId: threadId
      },
    });
    const messageId = res.data.id;
    const emailWithLabel = await gmail.users.messages.modify({
      userId: 'REDACTED',
      id: messageId,
      requestBody: {
        addLabelIds: [label.id],
      },
    });

    const response:IEmailSentResponse = {
      threadId: emailWithLabel.data.threadId,
      mailboxAccount: this.mailboxAccount,
      messageId: messageId
    } 

    return response;
  }

  private async createEmail(to: string, subject: string, message: string, threadId?: string) {
    try {
      const email = createMimeMessage();

      // Set the sender
      email.setSender(this.mailboxAccount.email);

      // Set recipients
      email.setRecipient(to, { type: 'To' });

      // Set thread ID if provided
      if (threadId) {
          const thread:gmail_v1.Schema$Thread = await this.getThreads(threadId,EmailFormat.MINIMAL) as gmail_v1.Schema$Thread;
          const originalMessageId = await this.getOriginalMessageId(thread.messages[0].id);
          email.setHeader('In-Reply-To', originalMessageId);
      }

      // Set subject
      email.setSubject(subject);

      // Add message content
      email.addMessage({
          contentType: 'text/html',
          data: message,
      });

      return email.asEncoded();
    } catch (error) {
      this.logger.error('Error creating email:', error);
      throw new Error('Failed to create email');
    }
  }

  async getOriginalMessageId(messageId: string): Promise<string> {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    const message2 = await gmail.users.messages.get({
      userId: 'REDACTED',
      id: messageId,
      format: 'metadata', 
    });
    return message2.data.payload.headers.filter(header => header.name === 'Message-Id')[0].value;
  }

  async getOrCreateLabel(labelName: string = 'AGENT SMITH') {
    try {
      // await this.ensureValidTokens();
      const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

      const res = await gmail.users.labels.list({
        userId: 'REDACTED',
      });

      const labels = res.data.labels || [];
      let label = labels.find((l) => l.name === labelName);

      if (!label) {
        const labelResponse = await gmail.users.labels.create({
          userId: 'REDACTED',
          requestBody: {
            name: labelName,
          },
        });
        label = labelResponse.data;
      }

      return label;
    } catch (error) {
      this.logger.error('Error in getOrCreateLabel:', error);
      throw new Error('Failed to get or create label');
    }
  }

  async watchLabel(): Promise<{ historyId: string; expiration: string }> {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    const label = await this.getOrCreateLabel();
    this.logger.debug('Watching label: ', label.name);
    this.logger.debug(`for user: ${this.mailboxAccount.email}`);
    
    try {
      const response = await gmail.users.watch({
        userId: 'REDACTED',
        requestBody: {
          labelIds: ['INBOX', 'SENT'],
          topicName: this.configService.get('GCP_TOPIC'),
          labelFilterBehavior: 'include',
        },
      });

      const { historyId, expiration } = response.data;
      

      return { historyId, expiration };
    } catch (error) {
      this.logger.error('Error setting up watch:', error);
      throw error;
    }
  }

  async getThreads(threadId: string,format: EmailFormat = EmailFormat.FULL) {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    try{
      const res = await gmail.users.threads.get({
        userId: 'REDACTED',
        id: threadId,
        format: format
      });
      return res.data;
    } catch (error) {
      this.logger.error(`Error fetching thread by thread id: ${error}`);
      return [];
    }
  }

  async getMessageDetails(messageId: string): Promise<gmail_v1.Schema$Message> {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    try {
      const response = await gmail.users.messages.get({
        userId: 'REDACTED',
        id: messageId,
        format: 'full'
      });

      return response.data;
      
    } catch (error) {
      this.logger.error('Error fetching message details:', error);
      throw error;
    }
  }

  async getHistoryByHistoryId(historyId: string): Promise<Array<{threadId: string, from: string}>> {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    try {
      const res = await gmail.users.history.list({
        userId: 'REDACTED',
        startHistoryId: historyId
      });
      
      if (!res.data.history) {
        return [];
      }

      const threadsInfo = res.data.history.flatMap(item => {
        const threads = [];
        
        if (item.messagesAdded) {
          threads.push(...item.messagesAdded.map(m => ({
            threadId: m.message.threadId,
            from: m.message.payload?.headers?.find(h => h.name.toLowerCase() === 'from')?.value || ''
          })));
        }
        return threads;
      }).filter((thread, index, self) => 
        thread.threadId && // Remove nulls
        self.findIndex(t => t.threadId === thread.threadId) === index // Remove duplicates
      );
      
      this.logger.debug(`Found ${threadsInfo.length} unique thread IDs`);
      
      return threadsInfo;
    } catch (error) {
      this.logger.error(`Error fetching history by history id: ${error}`);
      return [];
    }
  }
}
