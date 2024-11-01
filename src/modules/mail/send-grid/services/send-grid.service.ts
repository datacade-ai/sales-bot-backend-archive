import { BadRequestException, Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ConfigService } from '@nestjs/config';
import { default as sgMail } from '@sendgrid/mail';
import { Events } from 'src/events/events.enum';
import { InviteEmailDto } from '../dtos/invite-email.dto';

@Injectable()
export class SendGridService {
  constructor(private configService: ConfigService) {
    sgMail.setApiKey(this.configService.get<string>('SENDGRID_API_KEY'));
  }

  @OnEvent(Events.SEND_INVITE_EMAIL)
  async handleSendInviteEmail(payload: InviteEmailDto) {
    const baseUrl = this.configService.get<string>('BASE_URL');
    const sendgridFromEmail = this.configService.get<string>('SENDGRID_FROM_EMAIL');

    const msg = {
      to: payload.to,
      from:sendgridFromEmail,
      subject: 'Welcome to example.invalid',
      text: `You've been invited! Click here to join: ${baseUrl}?invite_token=${payload.inviteToken}`,
      html: `<p>You've been invited!</p><p>Click <a href="${baseUrl}/register?invite_token=${payload.inviteToken}">here</a> to join our platform.</p>`
    };

    try {
      await sgMail.send(msg);
      console.log('Email sent successfully');
    } catch (error) {
      throw new BadRequestException('Error sending email via SendGrid');
    }
  }
}