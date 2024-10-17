import { Body, Controller, Get, Inject, Post, Query, UsePipes } from "@nestjs/common";
import { GeneratedMessageService } from "./generatedMessage.service";
import { SchedulingService } from "./scheduling.service";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { FollowupService } from "./followup.service";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../organization/entities/organization.entity";
import { ValidationPipe } from "@nestjs/common";
import { UserOrganization } from "src/decorators/userOrganization.decorator";
import { UserOrganizations } from "../roles/entities/userOrganization.entity";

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

    @Get('pending')
    getPendingGeneratedMessages(@UserOrganization() userOrganization:UserOrganizations,@Query('page') page:number,@Query('recordsOnPage') recordsOnPage:number){
        return this.generatedMessageService.getPendingGeneratedMessages(userOrganization,page,recordsOnPage);
    }

    @Post('schedule')
    createSchedule(@Body() body:RequestUpdateMessageDto){
        return this.schedulingService.createSchedule(body);
    }

    @Get('scheduled')
    getScheduledMessages(@Organization() organization:Organizations){
        return this.schedulingService.getScheduledMessages(organization.id);
    }

    @Get('followup')
    getFollowupMessages(@Organization() organization:Organizations){
        return this.followupService.getFollowupMessages(organization.id);
    }

    @Post('update')
    @UsePipes(new ValidationPipe({transform:true}))
    updateMessage(@Body() body:RequestUpdateMessageDto){
        return this.generatedMessageService.updateMessages(body);
    }
}