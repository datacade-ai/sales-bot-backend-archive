import { Body, Controller, Get, Inject, Post, Query, UsePipes, ValidationPipe } from "@nestjs/common";
import { GeneratedMessageService } from "./generatedMessage.service";
import { SchedulingService } from "./scheduling.service";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { FollowupService } from "./followup.service";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../organization/entities/organization.entity";
import { UserOrganization } from "src/decorators/userOrganization.decorator";
import { UserOrganizations } from "../roles/entities/userOrganization.entity";
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";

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

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER])
    @Get('pending')
    getPendingGeneratedMessages(@UserOrganization() userOrganization:UserOrganizations,@Query('page') page:number,@Query('recordsOnPage') recordsOnPage:number){
        return this.generatedMessageService.getPendingGeneratedMessages(userOrganization,page,recordsOnPage);
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER])
    @Post('schedule')
    createSchedule(@Body() body:RequestUpdateMessageDto){
        return this.schedulingService.createSchedule(body);
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER])
    @Get('scheduled')
    getScheduledMessages(@Organization() organization:Organizations){
        return this.schedulingService.getScheduledMessages(organization.id);
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER])
    @Get('followup')
    getFollowupMessages(@Organization() organization:Organizations){
        return this.followupService.getFollowupMessages(organization.id);
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER])
    @Post('update')
    @UsePipes(new ValidationPipe({transform:true}))
    updateMessage(@Body() body:RequestUpdateMessageDto){
        return this.generatedMessageService.updateMessages(body);
    }
}