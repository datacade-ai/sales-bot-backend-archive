import { Injectable,Inject, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { LessThanOrEqual, Repository } from "typeorm";
import { SendingSchedule } from "./entities/sendingSchedule.entity";
import { ScheduleMessageDto } from "./dto/request-schedule-message.dto";
import { DateTime } from 'luxon';
import { GeneratedMessageService } from "./generatedMessage.service";
import { CreateSendingScheduleDto } from "./dto/create-schedule-message.dto";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ScheduleStatus } from "./dto/scheduleStatus.enum";
import { ThreadManagerService } from "../mail/meassage-storage/threadManager.service";
import { EmailService } from "../mail/email.service";
import { EmailDto } from "../mail/dto/email.dto";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { EmailThreadDto } from "../mail/meassage-storage/dto/emailThread.dto";
import { Events } from "src/events/events.enum";
import * as cityTimezone from 'city-timezones';

@Injectable()
export class SchedulingService {
    logger = new Logger('SchedulingService');
    
    constructor(
        @InjectRepository(SendingSchedule)
        private scheduleRepository: Repository<SendingSchedule>,

        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService,

        @Inject(ThreadManagerService)
        private readonly threadManagerService: ThreadManagerService,

        @Inject(EmailService)
        private readonly emailService: EmailService,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2
    ){}

    async createSchedule(schedule:ScheduleMessageDto):Promise<SendingSchedule>{
        const generatedMessage = await this.generatedMessageService.getGeneratedMessageById(schedule.generatedMessageId);
        const sendTime = generatedMessage.campaign.campaignSettings.emailSendTime.toISOString();
        const lead = generatedMessage.lead;
        const city = lead.city;

        const timezones = cityTimezone.lookupViaCity(city);
        const timezone = timezones[0].timezone;
        console.log(timezone);
        const scheduleTime = DateTime.fromISO(sendTime,{
            zone:timezone
        }).toJSDate();

        const scheduleInput:CreateSendingScheduleDto = {
            generatedMessage: generatedMessage,
            scheduledTime: scheduleTime,
        }
        const newSchedule = this.scheduleRepository.create(scheduleInput);
        this.generatedMessageService.approveMessage(generatedMessage.id);
        this.logger.debug(`Scheduling message from ${generatedMessage.campaign.name} for ${scheduleTime}`);
        return this.scheduleRepository.save(newSchedule);
    }

    @Cron(CronExpression.EVERY_30_SECONDS)
    async runScheduledMessages(){
        const currentDateTime = new Date();
    
        const schedules = await this.scheduleRepository.find({
            where: {
                status: ScheduleStatus.SCHEDULED,
                scheduledTime: LessThanOrEqual(currentDateTime)
            },
            relations: [
                'generatedMessage',
                'generatedMessage.campaign',
                'generatedMessage.campaign.userOrganization',
                'generatedMessage.campaign.userOrganization.organization',
                'generatedMessage.lead'
            ]
        });

        for(const schedule of schedules){
            const message = schedule.generatedMessage 
            this.logger.log(`Sending message ${message.id} to ${message.lead.email}`);

            const mailbox = await this.threadManagerService.getNextMailbox(message.campaign.userOrganization.organization.id)
            
            if(!mailbox){
                this.logger.error('No mailbox found for organization');
                continue;
            }
            
            const emailDto:EmailDto = {
                to: "redacted@example.invalid",
                subject: message.subject,
                message: message.body
            }
            
            const response = await this.emailService.sendEmail(mailbox.id,emailDto)
            const emailThread:EmailThreadDto = {
                threadId: response.threadId,
                mailboxAccount: response.mailboxAccount,
                generatedMessage: message,
                sentTo: message.lead.email
            }
            
            this.eventEmitter.emit(Events.EMAIL_SENT,emailThread)

            schedule.status = ScheduleStatus.SENT;
            schedule.sentTime = new Date();
            await this.scheduleRepository.save(schedule);
        }

        if (schedules.length > 0){
            this.logger.log(`Sent ${schedules.length} messages`);
        }
    }
}