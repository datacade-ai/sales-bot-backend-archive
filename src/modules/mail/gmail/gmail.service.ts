import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { gmail_v1, google } from 'googleapis';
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

  async setCredentials(mailboxAccountId: string) {
    const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId)

    this.oauth2Client.setCredentials({
      access_token: mailboxAccount.accessToken,
      refresh_token: mailboxAccount.refreshToken,
    });
    // Automatically refresh access token when it expires
    this.oauth2Client.on('tokens', (tokens) => {
      if (tokens.refresh_token) {
        mailboxAccount.refreshToken = tokens.refresh_token;
        this.mailService.updateMailbox(mailboxAccount)
      }
      mailboxAccount.accessToken = tokens.access_token;
      this.mailService.updateMailbox(mailboxAccount)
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

  async sendEmail(userEmail: string, subject: string, message: string, threadId?: string) {
    this.watchLabel();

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

    return emailWithLabel.data;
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
          topicName: 'REDACTED',
          labelFilterBehavior: 'include',
        },
      },
      (err, res) => {
        if (err) {
          console.error(err);
          return;
        }
        console.log(res.data);
      }
    );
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

  async augmentMessages(historyList:gmail_v1.Schema$ListHistoryResponse) {
    for (const historyItem of historyList.history) {
        if (historyItem.messagesAdded) {
            for (const messageAdded of historyItem.messagesAdded) {
                const messageDetails = await this.getMessageDetails(messageAdded.message.id);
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

    return historyList;
  }

  async getHistoryByHistoryId(historyId: string) {
    const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
    const res = await gmail.users.history.list({
      userId: 'REDACTED',
      startHistoryId: historyId
    });

    if (!res.data.history) {
      return res.data;
    }
    const augmentedHistory = await this.augmentMessages(res.data);

    return augmentedHistory;
  }
}
