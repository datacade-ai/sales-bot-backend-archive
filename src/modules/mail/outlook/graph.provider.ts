import { forwardRef, Inject, Injectable } from '@nestjs/common';
import axios from 'axios';
import { MicrosoftStrategy } from './microsoft.strategy';
import { MailService } from '../mail.service';
import { MailboxAccount } from '../entities/mailboxAccount.entity';
import { MailboxAccountDto } from '../dto/mail.dto';
import { EmailDto } from '../dto/email.dto';
import { Hosts } from '../entities/mailHosts.enum';
import { Logger } from '@nestjs/common';
import { EmailStorage } from '../meassage-storage/emailStorage.service';
import { EmailThreadDto } from '../meassage-storage/dto/emailThread.dto';
import { EmailSentRecDto } from '../meassage-storage/dto/emailSentRec.dto';
import { EmailFormat, IEmailSentResponse, IEmailServerAPI } from '../interfaces/EmailServerAPI.interface';
import { MailboxStatus } from '../dto/mailbox-status.dto';

@Injectable()
export class GraphProvider implements IEmailServerAPI{
  private readonly graphApiUrl = 'REDACTED';
  private readonly logger = new Logger(GraphProvider.name);

  accessToken: string;
  refreshToken: string;
  accessTokenExpires: Date;
  email: string;
  mailboxAccount: MailboxAccount;

  constructor(
    @Inject(forwardRef(() => MicrosoftStrategy))
    private readonly microsoftStrategy: MicrosoftStrategy,

    @Inject(forwardRef(() => MailService))
    private readonly mailService: MailService,

    @Inject(forwardRef(() => EmailStorage))
    private readonly emailStorage: EmailStorage,
  ) { }

  async setCredentials(mailboxAccountId: string): Promise<void> {
    const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId)
    if (!mailboxAccount) {
      throw new Error('Mailbox account not found for id : '+ mailboxAccountId);
    }

    const refreshedMailbox = await this.checkTokenExpiration(mailboxAccount);

    this.accessToken = refreshedMailbox.accessToken;
    this.refreshToken = refreshedMailbox.refreshToken;
    this.accessTokenExpires = refreshedMailbox.accessTokenExpires;
    this.email = refreshedMailbox.email;
    this.mailboxAccount = refreshedMailbox;
  }

  async sendEmail(to: string, subject: string, message: string, threadId?: string): Promise<IEmailSentResponse> {
    const draft = await this.createDraft(to,subject,message);

    try {
      const axiosResponse = await axios.post(`${this.graphApiUrl}/me/messages/${draft.id}/send`, {}, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const response:IEmailSentResponse = {
        threadId: draft.id,
        mailboxAccount: this.mailboxAccount
      } 

      return response;
    } catch (error) {
      throw new Error(`Failed to send draft: ${error.message}`);
    }
  }

  async getUserData(accessToken: string): Promise<any> {
    try {
      const response = await axios.get(`${this.graphApiUrl}/me`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to fetch user data: ${error.message}`);
    }
  }

  async createDraft(to: string, subject: string, message: string): Promise<any> {
    this.logger.debug(`Sending Email ${to}`);
    const draftEmail ={
        subject: subject,
        body: {
            contentType: "text",
            content: message
        },
        toRecipients: [
            {
                emailAddress: {
                    address: to
                }
            }
        ]
    }

    try {
      const response = await axios.post(`${this.graphApiUrl}/me/messages`, draftEmail, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'Prefer': 'IdType=ImmutableId'
        },
      });
      return response.data;
    } catch (error) {
      this.logger.error(error)
      throw new Error(`Failed to create draft: ${error.message}`);
    }
  }

  async readEmails(maiboxAccountId: number): Promise<any> {
    try {
      const response = await axios.get(`${this.graphApiUrl}/me/messages`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
      });
      return response.data;
    } catch (error) {
      // Log the error for more details
      console.error('Error details:', error.response ? error.response.data : error.message);
      throw new Error(`Failed to read emails: ${error.message}`);
    }
  }

  async checkTokenExpiration(mailboxAccount: MailboxAccount) {
    const now = new Date();
    if (now > mailboxAccount.accessTokenExpires) {
      this.logger.debug(`Token is being refreshed ${now} is less than ${mailboxAccount.accessTokenExpires}`);
      const tokens = await this.microsoftStrategy.refreshAccessToken(mailboxAccount.id);
      const expiresIn = new Date(new Date().getTime() + tokens.expires_in * 1000)
      const mailboxDto: MailboxAccountDto = {
        email: mailboxAccount.email,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        accessTokenExpires: expiresIn,
        host: mailboxAccount.host,
        status: MailboxStatus.ACTIVE
      }
      this.logger.debug(JSON.stringify(tokens));
      return await this.mailService.createMailbox(mailboxDto);
    }
    return mailboxAccount
  }

  async getThreads(threadId: string,format:EmailFormat = EmailFormat.FULL): Promise<any> {
    try{
      const response = await axios.get(`${this.graphApiUrl}/me/messages/${threadId}`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
      });
      return response.data;
    }catch (error) {
      throw new Error(`Failed to get threads: ${error.message}`);
    }
  }
}
