import { forwardRef, Inject, Injectable } from '@nestjs/common';
import axios from 'axios';
import { MicrosoftStrategy } from './microsoft.strategy';
import { MailService } from '../mail.service';
import { MailboxAccount } from '../entities/mailboxAccount.entity';
import { MailboxAccountDto } from '../dto/mail.dto';
import { EmailDto } from '../dto/email.dto';

@Injectable()
export class GraphProvider {
  private readonly graphApiUrl = 'REDACTED';

  constructor(
    @Inject(forwardRef(() => MicrosoftStrategy))
    private readonly microsoftStrategy: MicrosoftStrategy,

    @Inject(forwardRef(() => MailService))
    private readonly mailService: MailService
  ) {}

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

  async sendEmail(mailboxAccountId:number, email: EmailDto): Promise<any> {
    const mailboxAccount = await this.checkTokenExpiration(
      await this.mailService.findMailboxById(mailboxAccountId)
    );
    const formattedEmail = {
      message: {
        subject: email.subject,
        body: {
          contentType: 'Text',
          content: email.message,
        },
        toRecipients: [
          {
            emailAddress: {
              address: email.to,
            },
          },
        ],
      },
    }
    try {
      const response = await axios.post(`${this.graphApiUrl}/me/sendMail`, formattedEmail, {
        headers: {
          Authorization: `Bearer ${mailboxAccount.accessToken}`,
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  async readEmails(maiboxAccountId:number): Promise<any> {    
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

  async checkTokenExpiration(mailboxAccount:MailboxAccount) {
    const now = new Date();
    if (now < mailboxAccount.accessTokenExpires) {
      const tokens = await this.microsoftStrategy.refreshAccessToken(mailboxAccount.id);
      const mailboxDto:MailboxAccountDto = {
        email: mailboxAccount.email,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        accessTokenExpires: tokens.accessTokenExpires
      }
      return await this.mailService.createMailbox(mailboxDto);
    }
    return mailboxAccount
  }

}
