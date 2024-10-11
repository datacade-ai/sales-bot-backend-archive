import { BadRequestException, Body, Controller, Get,Logger,Post, Query, Req, Res, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { GoogleAuthGuard } from './guards/googleAuth.guard';
import { Request } from 'express';
import { EmailService } from './email.service';
import { EmailDto } from './dto/email.dto';
import { MailService } from './mail.service';
import { MicrosoftGuard } from './guards/microsoftAuth.guard';
import { ThreadManagerService } from './meassage-storage/threadManager.service';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ConfigService } from '@nestjs/config';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from '../organization/entities/organization.entity';
import { User } from 'src/decorators/user.decorator';
import { AddSignatureDto } from './dto/add-signature.dto';
import { RequestEmailDto } from './dto/request-email.dto';
import { GeneratedMessageService } from '../generated-email-management/generatedMessage.service';
import { RequestUpdateMessageDto } from '../generated-email-management/dto/request-update-message.dto';
import { GenerateMessage } from '../generated-email-management/entities/generateMessage.entity';
import { SetMailboxActiveDto } from './dto/mailbox-active.dto';
import { ReplyEmailDto } from './dto/reply-email.dto';
@Controller('mail')
export class MailController {

  logger = new Logger(MailController.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly mailService: MailService,
    private readonly threadManagerService: ThreadManagerService,
    private readonly configService:ConfigService,
    private readonly generatedMessageService: GeneratedMessageService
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
    @Organization() organization:Organizations,
    @Body() requestEmailDto:RequestUpdateMessageDto,
  ) {
    let generatedMessage:GenerateMessage;
    const mailbox = await this.threadManagerService.getNextMailbox(organization.id);

    if (!requestEmailDto.generatedMessageId){
        throw new BadRequestException('generatedMessageId is required');
    } 

    if (!mailbox){
      throw new BadRequestException('No available mailboxes! please add a mailbox or try again later');
    }

    if (requestEmailDto.isEdited){
        generatedMessage = await this.generatedMessageService.updateMessages(requestEmailDto);
        this.logger.debug(`GeneratedMessage updated new id: ${generatedMessage.id}, old id: ${requestEmailDto.generatedMessageId}`);
    } else {
        generatedMessage = await this.generatedMessageService.getGeneratedMessageById(requestEmailDto.generatedMessageId);
    }
    
    const emailDto:EmailDto = {
        to: generatedMessage.lead.email,
        subject: generatedMessage.subject,
        message: generatedMessage.body,
        generatedMessage: generatedMessage
    }

    try {
      await this.emailService.sendEmail(mailbox.id,emailDto);
      return {message: "Email sent successfully"}
    } catch (error) {
      this.logger.error(error.message);
      this.logger.error(error.stack);
      throw new BadRequestException('Failed to send email');
    }
  }

  @Get('get-mailboxes')
  async getMailboxes(@Organization() organization:Organizations) {
    return await this.mailService.getMailboxes(organization.id);
  }

  @Post("set-signature")
  setSignature(@Organization() organization:Organizations,@Body() addSignatureDto:AddSignatureDto){
    return this.mailService.setMailboxSignature(organization,addSignatureDto.mailboxId,addSignatureDto.signature);
  }

  @Get('get-threads')
  async getThreads(
    @User() user:PayloadDto
  ) {
    return this.threadManagerService.getThreadForUser(user);
  }

  @Get('get-emails-for-thread')
  async getEmailsForThread(
    @Query("threadId") threadId:string
  ) {
    return this.threadManagerService.getEmailsForThread(threadId);
  }

  @Post('set-mailbox-active')
  @UsePipes(new ValidationPipe({transform: true}))
  async setMailboxActive(
    @Organization() organization:Organizations,
    @Body() setMailboxActiveDto:SetMailboxActiveDto
  ) {
    return this.mailService.setMailboxActive(organization,setMailboxActiveDto);
  }

  @Post('reply')
  async replyEmail(
    @Organization() organization:Organizations,
    @Body() replyEmailDto:ReplyEmailDto
  ) {
    return this.threadManagerService.replyToThread(replyEmailDto);
  }
}
