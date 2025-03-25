import { BadRequestException, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { default as sgMail } from '@sendgrid/mail';
import { Events } from 'src/events/events.enum';
import { InviteEmailDto } from '../dtos/invite-email.dto';
import { EmailReplyParams } from '../dtos/reply.dto';

@Injectable()
export class SendGridService {
  private sendgridFromEmail:string
  constructor(private configService: ConfigService) {
    sgMail.setApiKey(this.configService.get<string>('SENDGRID_API_KEY'));
    this.sendgridFromEmail = this.configService.get<string>('SENDGRID_FROM_EMAIL');
  }

  @OnEvent(Events.SEND_INVITE_EMAIL)
  async handleSendInviteEmail(payload: InviteEmailDto) {
    const baseUrl = this.configService.get<string>('BASE_URL');


    const msg = {
      to: payload.to,
      from:this.sendgridFromEmail,
      subject: 'Welcome to example.invalid',
      text: `You've been invited! Click here to join: ${baseUrl}?invite_token=${payload.inviteToken}`,
      html: `<p>You've been invited!</p><p>Click <a href="${baseUrl}/register?invite_token=${payload.inviteToken}">here</a> to join our platform.</p>`
    };

    try {
      await sgMail.send(msg);
    } catch (error) {
      throw new BadRequestException('Error sending email via SendGrid');
    }
  }

  @OnEvent(Events.LINKEDIN_TOKEN_ISSUE_EMAIL)
  async handleLinkedInTokenIssue(payload:string ) {
    const msg = {
      to: ['redacted@example.invalid','redacted@example.invalid'],
      from:"redacted@example.invalid",
      subject: 'LinkedIn Token Issue',
      text: `The linkedin token has expired for this account Id ${payload} please check the account and refresh the token`,
      html: `<p>The linkedin token has expired for this account Id ${payload} please check the account and refresh the token</p>`
    };

    try {
      await sgMail.send(msg);
    } catch (error) {
      throw new BadRequestException('Error sending email via SendGrid');
    }
  }

  @OnEvent(Events.REPLY_RECEIVED_EMAIL)
  async handleReplyReceived(payload: EmailReplyParams ) {
    const msg = {
      to: payload.to,
      from: this.sendgridFromEmail,
      subject: 'You Have a New Reply',
      text: `You have received a reply: ${payload.from}`,
      html: `<p>You have received a reply from: ${payload.from}</p>`
    };

    try {
      await sgMail.send(msg);
    } catch (error) {
      throw new BadRequestException('Error sending email via SendGrid');
    }
  }

}