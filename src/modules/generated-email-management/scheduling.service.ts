import { Injectable,Inject, Logger, MethodNotAllowedException } from "@nestjs/common";
import { ScheduleMessageDto } from "./dto/request-schedule-message.dto";
import { GeneratedMessageService } from "./generatedMessage.service";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ThreadManagerService } from "../mail/meassage-storage/threadManager.service";
import { EmailService } from "../mail/email.service";
import { EmailDto } from "../mail/dto/email.dto";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { EmailThreadDto } from "../mail/meassage-storage/dto/emailThread.dto";
import { Events } from "src/events/events.enum";
import * as cityTimezone from 'city-timezones';
import { GenerateMessage } from "./entities/generateMessage.entity";
import { formatInTimeZone  } from 'date-fns-tz';
import { format, parse, isAfter, isBefore } from 'date-fns';
import Fuse from "fuse.js";
@Injectable()
export class SchedulingService {
    logger = new Logger('SchedulingService');
    
    constructor(
        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService,

        @Inject(ThreadManagerService)
        private readonly threadManagerService: ThreadManagerService,

        @Inject(EmailService)
        private readonly emailService: EmailService,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2
    ){}

    async createSchedule(schedule:ScheduleMessageDto):Promise<GenerateMessage>{
        const generatedMessage = await this.generatedMessageService.getGeneratedMessageById(schedule.generatedMessageId);
        return this.generatedMessageService.scheduleMessage(generatedMessage.id);
    }

    canSendMessage(
        from: string,
        to: string,
        timeZone: string
    ): boolean {
        // Get the current time in UTC
        const currentUtcTime = new Date().toISOString()
        const currentTimeInZone = formatInTimeZone(currentUtcTime,  timeZone, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
        const currentDateInZone = formatInTimeZone(currentUtcTime,  timeZone, "yyyy-MM-dd");
        this.logger.debug(`SystemTime: ${currentUtcTime}`);
        this.logger.debug(`SystemTime in Zone: ${currentTimeInZone}`);

        const sendingFromTime = parse(`${currentDateInZone} ${from}`, "yyyy-MM-dd HH:mm:ss", new Date());
        const sendingToTime = parse(`${currentDateInZone} ${to}`, "yyyy-MM-dd HH:mm:ss", new Date());
        const currentTime = parse(currentTimeInZone, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", new Date());

        this.logger.debug(`Sending From: ${sendingFromTime}`);
        this.logger.debug(`Sending To: ${sendingToTime}`);
        const isWithinInterval = isAfter(currentTime, sendingFromTime) && isBefore(currentTime, sendingToTime)
        
        if (!isWithinInterval){
            this.logger.debug(`${currentTime} not within the interval ${sendingFromTime} - ${sendingToTime}`)
        } else {
            this.logger.debug(`${currentTime} is within the interval ${sendingFromTime} - ${sendingToTime}`)
        }

        console.log(currentTime)
        console.log(currentTimeInZone)
        
        return isWithinInterval;
    }

    @Cron(CronExpression.EVERY_30_SECONDS)
    async runScheduledMessages(){
        const scheduledMessages = await this.generatedMessageService.getScheduledMessages();

        this.logger.debug(`total scheduled messages: ${scheduledMessages.length}`)
        const hydratedMessages = scheduledMessages.filter(message => {
            const timezonesInState = cityTimezone.findFromCityStateProvince(message.country);
            const cities = timezonesInState.map(timezone => timezone.city);
            var timezone;
            
            if (message.city){
                const fuse = new Fuse(cities, { includeScore: true });
                const result = fuse.search(message.city);
                timezone = timezonesInState.filter(timezone => timezone.city === result[0].item);
                
            } else {
                timezone = timezonesInState;
            }

            this.logger.debug(`User's state/city in db is  ${message.state}/${message.city} and timezone selected ${timezone[0].timezone}`)
            

            const canSend = this.canSendMessage(message.allowSendingFrom,message.allowSendingTo,timezone[0].timezone)
            
            return canSend;
        })
        let sent = 0;
        for(const message of hydratedMessages){
            this.logger.log(`Sending message ${message.messageId} to ${message.email}`);

            const mailbox = await this.threadManagerService.getNextMailbox(message.organizationId)
            
            if(!mailbox){
                this.logger.error('No available mailboxes found for organization. skipping message. retrying again soon');
                continue;
            }
            
            const emailDto:EmailDto = {
                to: "redacted@example.invalid",
                subject: message.subject,
                message: message.body
            }
            
            const response = await this.emailService.sendEmail(mailbox.id,emailDto)
            const generatedMessage = await this.generatedMessageService.getGeneratedMessageById(message.messageId);

            const emailThread:EmailThreadDto = {
                threadId: response.threadId,
                mailboxAccount: response.mailboxAccount,
                generatedMessage: generatedMessage,
                sentTo: message.email
            }
            sent++;
            this.eventEmitter.emit(Events.EMAIL_SENT,emailThread)
            this.generatedMessageService.approveMessage(message.messageId);
        }
        this.logger.debug(`processed messages: ${hydratedMessages.length}`)

        if (sent > 0){
            this.logger.log(`Sent messages: ${sent}`)
        }
    }
}