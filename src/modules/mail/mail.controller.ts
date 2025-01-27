import {  Body, Controller, Get,Logger,ParseArrayPipe,Post, Query, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { GoogleAuthGuard } from './guards/googleAuth.guard';
import { EmailService } from './email.service';
// import { EmailDto } from './dto/email.dto';
import { MailService } from './mail.service';
import { MicrosoftGuard } from './guards/microsoftAuth.guard';
import { ThreadManagerService } from './meassage-storage/threadManager.service';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from '../organization/entities/organization.entity';
import { AddSignatureDto } from './dto/add-signature.dto';
// import { GeneratedMessageService } from '../generated-email-management/generatedMessage.service';
// import { RequestUpdateMessageDto } from '../generated-email-management/dto/request-update-message.dto';
// import { GenerateMessage } from '../generated-email-management/entities/generateMessage.entity';
import { SetMailboxActiveDto } from './dto/mailbox-active.dto';
// import { ReplyEmailDto } from './dto/reply-email.dto';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';
// import { UserOrganization } from 'src/decorators/userOrganization.decorator';
// import { UserOrganizations } from '../roles/entities/userOrganization.entity';
import { ClassificationType } from 'src/modules/content/enums/classfication-type.enum';

@Controller('mail')
export class MailController {

  logger = new Logger(MailController.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly mailService: MailService,
    private readonly threadManagerService: ThreadManagerService,
    // private readonly generatedMessageService: GeneratedMessageService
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
  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('auth/microsoft/callback')
  @UseGuards(MicrosoftGuard)
  async microsoftAuthCallback() {
    return {message: "Mailbox Sucessfully added"}
  }

  // Google Auth Callback
  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('auth/google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleAuthCallback() {
    return {message: "Mailbox Sucessfully added"}
  }

  // @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  // @Post('send-email')
  // async sendEmail(
  //   @UserOrganization() userOrganization:UserOrganizations,
  //   @Body() requestEmailDto:RequestUpdateMessageDto,
  // ) {
  //   let generatedMessage:GenerateMessage;

  //   const campaignId = await this.generatedMessageService.getCurrentCampaignFromGeneratedMessage(requestEmailDto.generatedMessageId);
  //   const mailbox = await this.threadManagerService.getNextMailbox(userOrganization.id, campaignId);
  //   if (!requestEmailDto.generatedMessageId){
  //       throw new BadRequestException('generatedMessageId is required');
  //   } 

  //   if (!mailbox){
  //     throw new BadRequestException('No available mailboxes! please add a mailbox or try again later');
  //   }

  //   if (requestEmailDto.isEdited){
  //       generatedMessage = await this.generatedMessageService.updateMessages(requestEmailDto);
  //       this.logger.debug(`GeneratedMessage updated new id: ${generatedMessage.id}, old id: ${requestEmailDto.generatedMessageId}`);
  //   } else {
  //       generatedMessage = await this.generatedMessageService.getGeneratedMessageById(requestEmailDto.generatedMessageId);
  //   }
    
  //   const emailDto:EmailDto = {
  //       to: generatedMessage.lead.email,
  //       subject: generatedMessage.subject,
  //       message: generatedMessage.body,
  //       generatedMessage: generatedMessage
  //   }

  //   try {
  //     await this.emailService.sendEmail(mailbox.id,emailDto);
  //     return {message: "Email sent successfully"}
  //   } catch (error) {
  //     this.logger.error(error.message);
  //     this.logger.error(error.stack);
  //     throw new BadRequestException('Failed to send email');
  //   }
  // }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('get-mailboxes')
  async getMailboxes(
    @Organization() organization:Organizations,
    @UserOrganizationsPermissions() userOrganizationIds:number[]
  ) {
    return this.mailService.getMailboxesByUserOrganizationIdsAndOrganization(userOrganizationIds,organization.id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post("set-signature")
  setSignature(@Organization() organization:Organizations,@Body() addSignatureDto:AddSignatureDto){
    return this.mailService.setMailboxSignature(organization,addSignatureDto.mailboxId,addSignatureDto.signature);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('get-threads')
  async getThreads(
    @UserOrganizationsPermissions() userOrganizationIds:number[],
    @Query('classificationType', new ParseArrayPipe({ items: String, separator: ',' , optional: true })) classificationType:ClassificationType[]
  ) { 
    return this.threadManagerService.getThreadForUser(userOrganizationIds, classificationType);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('get-emails-for-thread')
  async getEmailsForThread(
    @Query("threadId") threadId:string
  ) {
    return this.threadManagerService.getEmailsForThread(threadId);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post('set-mailbox-active')
  @UsePipes(new ValidationPipe({transform: true}))
  async setMailboxActive(
    @Organization() organization:Organizations,
    @Body() setMailboxActiveDto:SetMailboxActiveDto
  ) {
    return this.mailService.setMailboxActive(organization,setMailboxActiveDto);
  }

  // @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  // @Post('reply')
  // async replyEmail(
  //   @Organization() organization:Organizations,
  //   @Body() replyEmailDto:ReplyEmailDto
  // ) {
  //   // return this.threadManagerService.replyToThread(replyEmailDto);
  // }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post('mark-as-read')
  async markAsRead(
    @Query("threadId") threadId: string
  ) {
    return this.threadManagerService.markAsRead(threadId);
  }
}
