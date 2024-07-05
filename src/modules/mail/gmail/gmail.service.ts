import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { google } from 'googleapis';
import creds from '../credentials/gmail-cred.json';
import { MailService } from '../mail.service';
import { EmailServerAPI } from '../interfaces/EmailServerAPI.interface';

@Injectable()
export class GmailService implements EmailServerAPI {
  private oauth2Client: OAuth2Client;

  constructor(
    @Inject(forwardRef(() => MailService))
    private readonly mailService: MailService
  ) {
    this.oauth2Client = new google.auth.OAuth2(
      creds.web.client_id,
      creds.web.client_secret,
      creds.web.redirect_uris[0],
    );
  }

  async setCredentials(email:string) {
    console.log('Setting credentials')
    const mailbox = await this.mailService.findMailboxByEmail(email)

    this.oauth2Client.setCredentials({
      access_token: mailbox.accessToken,
      refresh_token: mailbox.refreshToken,
    });
    console.log('Credentials set')
    // Automatically refresh access token when it expires
    this.oauth2Client.on('tokens', (tokens) => {
      if (tokens.refresh_token) {
        mailbox.refreshToken = tokens.refresh_token;
        this.mailService.updateMailbox(mailbox)
        console.log('New refresh token saved');
      }
      mailbox.accessToken = tokens.access_token;
      this.mailService.updateMailbox(mailbox)
      console.log('New access token:', tokens.access_token);
    });
  }

  async createDraft(userEmail: string, subject: string, message: string) {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const raw = this.createEmail(userEmail, subject, message);

    const res = await gmail.users.drafts.create({
      userId: 'REDACTED',
      requestBody: {
        message: {
          raw: raw,
        },
      },
    });

    return res.data;
  }

  async sendEmail(userEmail: string, subject: string, message: string) {

    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

    const raw = this.createEmail(userEmail, subject, message);

    const res = await gmail.users.messages.send({
      userId: 'REDACTED',
      requestBody: {
        raw: raw,
      },
    });

    return res.data;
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
}
