import { Body, Controller, Get,Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { GoogleAuthGuard } from './guards/googleAuth.guard';
import { Request } from 'express';
import { EmailService } from './email.service';
import { EmailDto } from './dto/email.dto';
import { MailService } from './mail.service';
import { MicrosoftGuard } from './guards/microsoftAuth.guard';
import { ThreadManagerService } from './threadManager.service';
import { AuthGuard } from 'src/guards/auth.guard';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ConfigService } from '@nestjs/config';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
@Controller('mail')
export class MailController {
  constructor(
    private readonly emailService: EmailService,
    private readonly mailService: MailService,
    private readonly threadManagerService: ThreadManagerService,
    private readonly configService:ConfigService
  ) {}

  // Google Auth Endpoint
  @SkipAuth()
  @SkipPermission()
  @SkipOrganization()
  @Get('auth/google')
  @UseGuards(GoogleAuthGuard)
  async googleAuth() {
    return { message: 'Google Auth'}
  }

  // Microsoft Auth Endpoint
  @SkipAuth()
  @SkipPermission()
  @SkipOrganization()
  @Get('auth/microsoft')
  @UseGuards(MicrosoftGuard)
  async microsoftAuth() {}

  // Microsoft Auth Callback
  @Get('auth/microsoft/callback')
  @UseGuards(MicrosoftGuard)
  async microsoftAuthCallback(@Res() res) {
    return {message: "Mailbox Sucessfully added"}
  }

  // Google Auth Callback
  @Get('auth/google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleAuthCallback(@Query() query) {
    return {message: "Mailbox Sucessfully added"}
  }

  @Post('send-email')
  async sendEmail(
    @Query("mailboxId") mailboxId:number,
    @Body() emailDto:EmailDto,
  ) {
    return await this.emailService.sendEmail(mailboxId,emailDto);
  }

  @Get('read-email')
  async readEmails(
    @Query("mailboxId") mailboxId:number
  ) {
    return await this.emailService.readEmails(mailboxId);
  }

  @Get('get-mailboxes')
  // @UseGuards(AuthGuard)
  async getMailboxes(
    @Req() req:Request
  ) {
    const user = req.user as PayloadDto;
    return await this.mailService.getMailboxes(user.id);
  }

  @Get('get-threads')
  @UseGuards(AuthGuard)
  async getThreads(
    @Req() req:Request
  ) {
    const user = req.user as PayloadDto;
    return this.threadManagerService.getThreadForUser(user.id);
  }

  @Get('get-emails-for-thread')
  @UseGuards(AuthGuard)
  async getEmailsForThread(
    @Query("threadId") threadId:string
  ) {
    return this.threadManagerService.getEmailsForThread(threadId);
  }
}
