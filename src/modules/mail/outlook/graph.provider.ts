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

@Injectable()
export class GraphProvider{
  private readonly graphApiUrl = 'REDACTED';
  private readonly logger = new Logger(GraphProvider.name);
  constructor(
    @Inject(forwardRef(() => MicrosoftStrategy))
    private readonly microsoftStrategy: MicrosoftStrategy,

    @Inject(forwardRef(() => MailService))
    private readonly mailService: MailService,

    @Inject(forwardRef(() => EmailStorage))
    private readonly emailStorage: EmailStorage,
  ) { }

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

  async createDraft(mailboxAccountId: number, email: EmailDto): Promise<any> {
    const mailboxAccount = await this.checkTokenExpiration(
      await this.mailService.findMailboxById(mailboxAccountId)
    );

    this.logger.debug(`Sending Email ${email}`);
    const draftEmail ={
        subject: email.subject,
        body: {
            contentType: "text",
            content: email.message
        },
        toRecipients: [
            {
                emailAddress: {
                    address: email.to
                }
            }
        ]
    }

    try {
      const response = await axios.post(`${this.graphApiUrl}/me/messages`, draftEmail, {
        headers: {
          Authorization: `Bearer ${mailboxAccount.accessToken}`,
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

  async sendEmail(mailboxAccountId: number, email: EmailDto): Promise<any> {
    const mailboxAccount = await this.checkTokenExpiration(
      await this.mailService.findMailboxById(mailboxAccountId,Hosts.OUTLOOK)
    );

    const draft = await this.createDraft(mailboxAccountId, email);
    try {
      const response = await axios.post(`${this.graphApiUrl}/me/messages/${draft.id}/send`, {}, {
        headers: {
          Authorization: `Bearer ${mailboxAccount.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      return response.data;
    } catch (error) {
      throw new Error(`Failed to send draft: ${error.message}`);
    }
  }

  async readEmails(maiboxAccountId: number): Promise<any> {
    const mailboxAccount = await this.checkTokenExpiration(
      await this.mailService.findMailboxById(maiboxAccountId)
    );
    try {
      const response = await axios.get(`${this.graphApiUrl}/me/messages`, {
        headers: {
          Authorization: `Bearer ${mailboxAccount.accessToken}`,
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
        host: mailboxAccount.host
      }
      this.logger.debug(JSON.stringify(tokens));
      return await this.mailService.createMailbox(mailboxDto);
    }
    return mailboxAccount
  }

  getThreads(threadId: string) {
    
  }
  setCredentials(mailboxAccountId: string) {
    
  }

}
