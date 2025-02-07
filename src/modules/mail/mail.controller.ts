import {  Body, Controller, Get,Logger,Param,Post, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { GoogleAuthGuard } from './guards/googleAuth.guard';
import { EmailService } from './email.service';
import { MailService } from './mail.service';
import { MicrosoftGuard } from './guards/microsoftAuth.guard';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from '../organization/entities/organization.entity';
import { AddSignatureDto } from './dto/add-signature.dto';
import { SetMailboxActiveDto } from './dto/mailbox-active.dto';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';

@Controller('mail')
export class MailController {

  logger = new Logger(MailController.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly mailService: MailService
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
  @Post('set-mailbox-active')
  @UsePipes(new ValidationPipe({transform: true}))
  async setMailboxActive(
    @Organization() organization:Organizations,
    @Body() setMailboxActiveDto:SetMailboxActiveDto
  ) {
    return this.mailService.setMailboxActive(organization,setMailboxActiveDto);
  }


  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post('delete-mailbox/:mailboxId')
  async deleteMailbox(@Param("mailboxId") mailboxId: number){
    return this.mailService.deleteMailbox(mailboxId);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('get-campaign-count/:mailboxId')
  async getCampaignCount(@Param("mailboxId") mailboxId: number){
    return this.mailService.getCampaignCount(mailboxId);
  }
}
