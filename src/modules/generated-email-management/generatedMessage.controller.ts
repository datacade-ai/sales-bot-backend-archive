import { Body, Controller, Get, Inject, Post, Query, UsePipes, ValidationPipe } from "@nestjs/common";
import { GeneratedMessageService } from "./generatedMessage.service";
import { SchedulingService } from "./scheduling.service";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { FollowupService } from "./followup.service";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../organization/entities/organization.entity";
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";
import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";

@Controller('messages')
export class GeneratedMessageController {
    constructor(
        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService,

        @Inject(SchedulingService)
        private readonly schedulingService: SchedulingService,

        @Inject(FollowupService)
        private readonly followupService: FollowupService
    ) {}

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('pending')
    getPendingGeneratedMessages(
        @Query('page') page:number,@Query('recordsOnPage') recordsOnPage:number ,@Query('parentCampaignId') parentCampaignId:number  ,
        @UserOrganizationsPermissions() userOrganizationPermissions:number[],
        @Organization() organization:Organizations
    ){
        return this.generatedMessageService.getPendingGeneratedMessages(userOrganizationPermissions,organization.id,page,recordsOnPage , parentCampaignId );
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Post('schedule')
    createSchedule(@Body() body:RequestUpdateMessageDto){
        return this.schedulingService.createSchedule(body);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('scheduled')
    getScheduledMessages( @UserOrganizationsPermissions() userOrganizationPermissions:number[] ){
        return this.schedulingService.getScheduledMessagesByUserOrganizationIds(userOrganizationPermissions);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('followup')
    getFollowupMessages(@Query('message_id') messageId:number){
        return this.followupService.getFollowupMessages(messageId);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])    
    @Post('update')
    @UsePipes(new ValidationPipe({transform:true}))
    updateMessage(@Body() body:RequestUpdateMessageDto){
        return this.generatedMessageService.updateMessages(body);
    }
}