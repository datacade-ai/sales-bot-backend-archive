import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { gmail_v1, google } from 'googleapis';
import { MailService } from '../mail.service';
import { EmailServerAPI } from '../interfaces/EmailServerAPI.interface';
import { EmailStorage } from '../emailStorage.service';
import { EmailThreadDto } from '../dto/emailThread.dto';
import { EmailSentRecDto } from '../dto/emailSentRec.dto';
import { Logger } from '@nestjs/common';
import { CampaignEnrichedLeadsProvider } from 'src/modules/campaigns/campaignEnrichedLeads.service';
import { ConfigService } from '@nestjs/config';
@Injectable()
export class GmailService {
  private oauth2Client: OAuth2Client;
  private userEmail: string;
  private mailBoxAccountId: number;
  private logger = new Logger(GmailService.name);
  constructor(
    @Inject(forwardRef(() => MailService))
    private readonly mailService: MailService,
  
    @Inject(forwardRef(() => EmailStorage))
    private readonly emailStorage: EmailStorage,

    @Inject(forwardRef(() => CampaignEnrichedLeadsProvider))
    private readonly campaignEnrichedLeadsProvider: CampaignEnrichedLeadsProvider,

    private readonly configService: ConfigService
  ) {
    this.oauth2Client = new google.auth.OAuth2(
      configService.get('GOOGLE_OAUTH_CLIENT_ID'),
      configService.get('GOOGLE_OAUTH_CLIENT_SECRET'),
      configService.get('GOOGLE_OAUTH_REDIRECT_URIS'),
    );
  }

  async setCredentials(mailboxAccountId: string) {
    const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId)
    if (!mailboxAccount) {
      throw new Error('Mailbox account not found for id : '+ mailboxAccountId);
    }
    this.userEmail = mailboxAccount.email; 
    this.mailBoxAccountId = mailboxAccount.id;
    this.oauth2Client.setCredentials({
      access_token: mailboxAccount.accessToken,
      refresh_token: mailboxAccount.refreshToken,
    });
    // Automatically refresh access token when it expires
    this.oauth2Client.on('tokens', (tokens) => {
      this.logger.debug('Gmail Tokens are refreshed');
      if (tokens.refresh_token) {
        mailboxAccount.refreshToken = tokens.refresh_token;
        this.mailService.updateMailbox(mailboxAccount)
      }
      mailboxAccount.accessToken = tokens.access_token;
      this.mailService.updateMailbox(mailboxAccount)
    });
  }

  async createDraft(userEmail: string, subject: string, message: string) {}

  async sendEmail(to: string|number, subject: string, message: string, threadId?: string): Promise<EmailThreadDto> {
    this.watchLabel();
    
    let userEmail:string;
    let campaign_email_id: number;
    if (typeof to === 'number') {
      const email = await this.campaignEnrichedLeadsProvider.getOne(to);
      campaign_email_id = to;
      userEmail = email.recipient_employee_email;
    } else {
      userEmail = to;
    }

    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    const label = await this.getOrCreateLabel();

    const raw = this.createEmail(userEmail, subject, message);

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

    // saving the thread and message to db
    const threadDto:EmailThreadDto = {
      threadId: emailWithLabel.data.threadId,
      mailboxAccountId: this.mailBoxAccountId,
      campaignEmailId: campaign_email_id,
      sentTo: userEmail
    }
    
    const emailSentRecDto:EmailSentRecDto = {
      threadId: emailWithLabel.data.threadId,
      messageId: messageId
    }

    const sentEmail = await this.emailStorage.createSentRec(emailSentRecDto);
    
    const createdThread = await this.emailStorage.createThread(threadDto);

    return createdThread;
  }

  private createEmail(to: string, subject: string, message: string) {
    const str = [
      'Content-Type: text/plain; charset="UTF-8"\n',
      'MIME-Version: 1.0\n',
      `To: ${to}\n`,
      `Subject: ${subject}\n\n`,
      message,
    ].join('');

    return Buffer.from(str)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  async readEmails() {

    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const res = await gmail.users.messages.list({
      userId: 'REDACTED',
      maxResults: 10
    });

    const messages = res.data.messages || [];
    const emails = [];

    for (const message of messages) {
      const msg = await gmail.users.messages.get({
        userId: 'REDACTED',
        id: message.id,
      });
      emails.push(msg.data);
    }

    return emails;
  }

  async getOrCreateLabel(labelName: string = 'SALES_BACKEND') {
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
  }

  async watchLabel() {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    const label = await this.getOrCreateLabel();
    gmail.users.stop({
      userId: 'REDACTED'
    })
    gmail.users.watch(
      {
        userId: 'REDACTED',
        requestBody: {
          labelIds: ['INBOX','SENT'],
          topicName: this.configService.get('GCP_TOPIC'),
          labelFilterBehavior: 'include',
        },
      },
      (err, res) => {
        if (err) {
          console.error(err);
          return;
        }
        this.logger.debug('Watch response for user');
      }
    );
  }

  async getThreads(threadId: string,format: 'full'|'metadata'|'minimal' = 'full') {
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

  async getMessageDetails(messageId: string) {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    try {
        const response = await gmail.users.messages.get({
            userId: 'REDACTED',
            id: messageId,
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching message details:', error);
        throw error;
    }
  }

  async augmentMessages(historyList:gmail_v1.Schema$ListHistoryResponse):Promise<gmail_v1.Schema$HistoryMessageAdded[]> {
    for (const historyItem of historyList.history) {
        if (historyItem.messagesAdded) {
            for (const messageAdded of historyItem.messagesAdded) {
                let messageDetails: gmail_v1.Schema$Message;
                try{
                  messageDetails = await this.getMessageDetails(messageAdded.message.id);
                } catch {
                  this.logger.error(`Error fetching message details for message with id ${messageAdded.message.id}`);
                  continue;
                }
                const headers = messageDetails.payload.headers;

                // Extracting specific fields from the message headers
                const subject = headers.find(header => header.name === 'Subject')?.value;
                const from = headers.find(header => header.name === 'From')?.value;
                const to = headers.find(header => header.name === 'To')?.value;
                const body = messageDetails.payload.parts?.find(part => part.mimeType === 'text/plain')?.body.data;

                messageAdded.message["subject"] = subject;
                messageAdded.message["from"] = from;
                messageAdded.message["to"] = to;
                messageAdded.message["body"] = body;
            }
        }
    }
    const flattenedMessages = historyList.history
      .flatMap(item => item.messagesAdded)
      .filter(message => message !== null && message !== undefined);
    return flattenedMessages;
  }

  async ensureValidTokens() {
    const currentTime = Math.floor(Date.now() / 1000);
    const tokenExpiryTime = this.oauth2Client.credentials.expiry_date / 1000;

    if (tokenExpiryTime && tokenExpiryTime < currentTime + 300) {
      await this.oauth2Client.refreshAccessToken();
      const tokens = this.oauth2Client.credentials;
      const mailboxAccount = await this.mailService.findMailboxById(this.mailBoxAccountId);
      mailboxAccount.accessToken = tokens.access_token;
      if (tokens.refresh_token) {
        mailboxAccount.refreshToken = tokens.refresh_token;
      }
      await this.mailService.updateMailbox(mailboxAccount);
    }
  }

  async getHistoryByHistoryId(historyId: string): Promise<gmail_v1.Schema$HistoryMessageAdded[]|[]> {
    await this.ensureValidTokens();
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    try{
      const res = await gmail.users.history.list({
        userId: 'REDACTED',
        startHistoryId: historyId
      });
      if (!res.data.history) {
        const messageAdded = [];
        return messageAdded
      }
      this.logger.debug('History received: ',res.data);
      const augmentedHistory = await this.augmentMessages(res.data);
      
      return augmentedHistory;
    } catch (error) {
      this.logger.error(`Error fetching history by history id: ${error}`);
      return [];
    }
  }
}
