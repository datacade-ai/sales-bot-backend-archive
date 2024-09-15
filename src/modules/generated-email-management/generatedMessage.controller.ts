import { Body, Controller, Get, Inject, Post, Query, Req, UsePipes } from "@nestjs/common";
import { GeneratedMessageService } from "./generatedMessage.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { ScheduleMessageDto } from "./dto/request-schedule-message.dto";
import { SchedulingService } from "./scheduling.service";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { FollowupService } from "./followup.service";
import { RequestCreateFollowupDto } from "./dto/create-followup.dto";
import { User } from "src/decorators/user.decorator";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../organization/entities/organization.entity";
import { ValidationPipe } from "@nestjs/common";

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
    getPendingGeneratedMessages(@User() user:PayloadDto,@Query('page') page:number,@Query('recordsOnPage') recordsOnPage:number){
        return this.generatedMessageService.getPendingGeneratedMessages(user,page,recordsOnPage);
    }

    @Post('schedule')
    createSchedule(@Body() body:RequestUpdateMessageDto){
        return this.schedulingService.createSchedule(body);
    }

    @Get('scheduled')
    getScheduledMessages(@User() user:PayloadDto,@Organization() organization:Organizations){
        return this.schedulingService.getScheduledMessages(organization.id);
    }

    @Get('followup')
    getFollowupMessages(@User() user:PayloadDto,@Organization() organization:Organizations){
        return this.followupService.getFollowupMessages(organization.id);
    }

    @Post('update')
    @UsePipes(new ValidationPipe({transform:true}))
    updateMessage(@Body() body:RequestUpdateMessageDto){
        return this.generatedMessageService.updateMessages(body);
    }
}