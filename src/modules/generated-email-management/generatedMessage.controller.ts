import { Body, Controller, Get, Inject, Post, Req } from "@nestjs/common";
import { GeneratedMessageService } from "./generatedMessage.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { ScheduleMessageDto } from "./dto/request-schedule-message.dto";
import { SchedulingService } from "./scheduling.service";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { FollowupService } from "./followup.service";
import { RequestCreateFollowupDto } from "./dto/create-followup.dto";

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
    getPendingGeneratedMessages(@Req() req:Request){
        const user = req.user as PayloadDto;
        return this.generatedMessageService.getPendingGeneratedMessages(user);
    }

    @Post('schedule')
    createSchedule(@Body() body:ScheduleMessageDto){
        return this.schedulingService.createSchedule(body);
    }

    @Get('scheduled')
    getScheduledMessages(@Req() req:Request){
        const user = req.user as PayloadDto;
        const organization = user.userOrganizationId[0].id
        return this.schedulingService.getScheduledMessages(organization);
    }

    @Post('update')
    updateMessage(@Body() body:RequestUpdateMessageDto){
        return this.generatedMessageService.updateGeneratedMessage(body);
    }

    @Post('followup')
    createFollowup(@Body() body:RequestCreateFollowupDto){
        return this.followupService.saveFollowUp(body);
    }

}