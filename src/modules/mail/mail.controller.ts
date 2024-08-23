import { Body, Controller, Get,Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { GoogleAuthGuard } from './guards/googleAuth.guard';
import { Request } from 'express';
import { EmailService } from './email.service';
import { EmailDto } from './dto/email.dto';
import { MailService } from './mail.service';
import { MicrosoftGuard } from './guards/microsoftAuth.guard';
import { ThreadManagerService } from './meassage-storage/threadManager.service';
import { AuthGuard } from 'src/guards/auth.guard';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ConfigService } from '@nestjs/config';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { DatabaseCreateCommand } from 'typeorm-extension';

@Controller('mail')
export class MailController {
  constructor(
    private readonly emailService: EmailService,
    private readonly mailService: MailService,
    private readonly threadManagerService: ThreadManagerService,
    private readonly configService:ConfigService,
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
    @Req() req: Request,
    @Body() emailDto:EmailDto,
  ) {
    const user = req['user'] as PayloadDto;
    const organizationId = user.organizationIds[0].id;
    const mailbox = await this.threadManagerService.getNextMailbox(organizationId)
    console.log(`select mailbox ${mailbox.email}`);

    console.log(`send email using ${mailbox.host}`);

    emailDto.to = "redacted@example.invalid";

    return await this.emailService.sendEmail(mailbox.id,emailDto);
  }

  @Get('get-mailboxes')
  async getMailboxes(@Req() req: Request) {
    const user = req['user'] as PayloadDto;
    const userOrganization = user.organizationIds[0];
    return await this.mailService.getMailboxes(userOrganization.id);
  }

  @Get('get-threads')
  async getThreads(
    @Req() req: Request
  ) {
    const user = req.user as PayloadDto;
    const organization = user.organizationIds[0];
    return this.threadManagerService.getThreadForUser(user);
  }

  @Get('get-emails-for-thread')
  async getEmailsForThread(
    @Query("threadId") threadId:string
  ) {
    return this.threadManagerService.getEmailsForThread(threadId);
  }
}
