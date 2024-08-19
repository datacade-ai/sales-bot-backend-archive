import { Body, Controller, Get, Inject, Post, Req } from "@nestjs/common";
import { GeneratedMessageService } from "./generatedMessage.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { ScheduleMessageDto } from "./dto/request-schedule-message.dto";
import { SchedulingService } from "./scheduling.service";

@Controller('messages')
export class GeneratedMessageController {
    constructor(
        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService,

        @Inject(SchedulingService)
        private readonly schedulingService: SchedulingService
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

}