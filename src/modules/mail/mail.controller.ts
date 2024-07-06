import { Body, Controller, Get,Post, Query, Req, UseGuards } from '@nestjs/common';
import { GoogleStrategy } from './gmail/google.strategy';
import { GoogleAuthGuard } from './guards/auth.guard';
import { Request } from 'express';
import { EmailService } from './gmail/email.service';
import { EmailDto } from './dto/email.dto';
import { AuthGuard } from 'src/guards/auth.guard';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { MailService } from './mail.service';

@Controller('mail')
export class MailController {
  constructor(
    private readonly googleStrategy: GoogleStrategy,
    private readonly emailService: EmailService,
    private readonly mailService: MailService
  ) {}


  @Get('auth/google')
  @UseGuards(GoogleAuthGuard)
  async googleAuth() {
    return { message: 'Google Auth'}
  }

  @Get('auth/google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleAuthCallback(@Req() req:Request) {
    return req.user;
  }

  @Post('send-email')
  async sendEmail(
    @Query("mailboxEmail") mailboxEmail:string,
    @Body() emailDto:EmailDto,
  ) {
    return await this.emailService.sendEmail(mailboxEmail,emailDto);
  }

  @Get('read-email')
  async readEmails(
    @Query("mailboxEmail") mailboxEmail:string
  ) {
    return await this.emailService.readEmails(mailboxEmail);
  }

  @Get('get-mailboxes')
  @UseGuards(AuthGuard)
  async getMailboxes(
    @Req() req:Request
  ) {
    const userId = req["user"] as PayloadDto;
    return await this.mailService.getMailboxes(userId.id);
  }

}
