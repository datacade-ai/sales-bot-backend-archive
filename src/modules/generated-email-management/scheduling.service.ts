import { Injectable,Inject, Logger, BadRequestException, forwardRef } from "@nestjs/common";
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
import { parse, isAfter, isBefore } from 'date-fns';
import Fuse from "fuse.js";
import { CreateScheduleDto } from "./dto/create-schedule.dto";
import { ScheduleStatus } from "./dto/scheduleStatus.enum";
import { ScheduledMessages } from "./entities/scheduledMessages.entity";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { EmailStatus } from "./dto/statuses.enum";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { CommonUtils } from "src/utils/common-utils";
import { GetScheduledMessagesDto } from "./dto/get-scheduled-messages.dto";
import { DayOfWeek } from "../campaign-v2/entities/campaign.enum";

@Injectable()
export class SchedulingService {
    logger = new Logger('SchedulingService');
    
    constructor(
        @Inject(forwardRef(()=>GeneratedMessageService))
        private readonly generatedMessageService: GeneratedMessageService,

        @Inject(ThreadManagerService)
        private readonly threadManagerService: ThreadManagerService,

        @Inject(EmailService)
        private readonly emailService: EmailService,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,

        @InjectRepository(ScheduledMessages)
        private readonly scheduledMessagesRepository: Repository<ScheduledMessages>
    ){}

    getTimezone(country:string,city?:string):string{
        const timezonesInState = cityTimezone.findFromCityStateProvince(country);
        const cities = timezonesInState.map(timezone => timezone.city);
        var timezone:cityTimezone.CityData[];
        
        if (city){
            const fuse = new Fuse(cities, { includeScore: true });
            const result = fuse.search(city);
            timezone = timezonesInState.filter(timezone => timezone.city === result[0].item);
        } else {
            timezone = timezonesInState;
        }
        return timezone[0].timezone
    }

    async createSchedule(schedule:RequestUpdateMessageDto):Promise<ScheduledMessages>{
        let generatedMessage:GenerateMessage;

        if (!schedule.generatedMessageId){
            throw new BadRequestException('generatedMessageId is required');
        }

        if (schedule.isEdited){
            generatedMessage = await this.generatedMessageService.updateMessages(schedule);
        } else {
            generatedMessage = await this.generatedMessageService.getGeneratedMessageById(schedule.generatedMessageId);
        }
        
        if (generatedMessage.status == EmailStatus.APPROVED){
            throw new BadRequestException('message already approved');
        }

        const from = generatedMessage.campaign.allowSendingFrom
        const to = generatedMessage.campaign.allowSendingTo
        const timezone = this.getTimezone(generatedMessage.lead.country,generatedMessage.lead.city);

        const scheduleDto:CreateScheduleDto = {
            to: generatedMessage.lead.email,
            generatedMessageId: generatedMessage.id,
            timezone: timezone,
            status: ScheduleStatus.SCHEDULED,
            sendingFrom: from,
            sendingTo: to,
            organizationId: generatedMessage.campaign.baseColumn.userOrganization.organization.id
        } 

        await this.generatedMessageService.approveMessage(generatedMessage.id);
        const scheduledMessage = this.scheduledMessagesRepository.create(scheduleDto);
        const scheduledMessageWithUserOrganization = CommonUtils.addUserOrganizationId(scheduledMessage,generatedMessage.baseColumn.userOrganizationId);

        return this.scheduledMessagesRepository.save(scheduledMessageWithUserOrganization);
    }

    timeStringFromDate(date:Date):string{
        const timeString = date.toLocaleTimeString('en-GB', { // 'en-GB' ensures 24-hour format
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false // Use 24-hour format
          });
        return timeString;
    }

    async getScheduledMessagesByUserOrganizationIds(userOrganizationIds:number[] ):Promise<GetScheduledMessagesDto[]>{ 
        const scheduledMessages = await this.scheduledMessagesRepository.find({
            where: {
                status: ScheduleStatus.SCHEDULED,
                baseColumn:{
                    userOrganizationId: In(userOrganizationIds)
                }
            },
            relations: {
                generatedMessage:{
                    lead: true
                }
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })

        return scheduledMessages.map(scheduledMessage => ({
            subject: scheduledMessage.generatedMessage.subject,
            body: scheduledMessage.generatedMessage.body,
            sendingFrom: scheduledMessage.sendingFrom,
            sendingTo: scheduledMessage.sendingTo,
            messageId: scheduledMessage.generatedMessage.id,
            lead: {
                id: scheduledMessage.generatedMessage.lead.id,
                firstName: scheduledMessage.generatedMessage.lead.firstName,
                lastName: scheduledMessage.generatedMessage.lead.lastName,
                photoURL: scheduledMessage.generatedMessage.lead.photoURL,
                email: scheduledMessage.to
            }
        }));
    }

    getScheduledMessages():Promise<ScheduledMessages[]>{
        const messages = this.scheduledMessagesRepository.find({
            where: {
                status: ScheduleStatus.SCHEDULED,
                generatedMessage:{
                    campaign:{
                        parent:{
                            children:{
                                isCurrent:true,
                                isActive:true
                            }
                        }
                    }
                }
            },
            relations: {
                generatedMessage:{
                    campaign: {
                        parent:{
                            children:true
                        }
                    }
                },
                organization: true
            },
            select:{
                generatedMessage:{
                    id:true,
                    subject:true,
                    body:true,
                    baseColumn:{
                        userOrganizationId:true
                    },
                    campaignId:true,
                    leadId:true,    
                    campaign:{
                        id:true,
                        dayOfWeek:true,
                        parent:{
                            id:true,
                            children:{
                                id:true
                            }
                        }
                    }
                }
            }
        })

        return messages;
    }

    async markAsSent(scheduleId:number,sentAt:Date):Promise<void>{
        const message = await this.scheduledMessagesRepository.findOne({where:{id:scheduleId}});
        message.sentAt = sentAt;
        message.status = ScheduleStatus.SENT;
        this.scheduledMessagesRepository.save(message);
    }

    canSendMessage(
        from: string,
        to: string,
        timeZone: string,
        applicableDays: DayOfWeek[]
    ): boolean {
        // Get the current time in UTC
        const currentUtcTime = new Date().toISOString()
        const currentTimeInZone = formatInTimeZone(currentUtcTime,  timeZone, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
        const currentDateInZone = formatInTimeZone(currentUtcTime,  timeZone, "yyyy-MM-dd");

        const sendingFromTime = parse(`${currentDateInZone} ${from}`, "yyyy-MM-dd HH:mm:ss", new Date());
        const sendingToTime = parse(`${currentDateInZone} ${to}`, "yyyy-MM-dd HH:mm:ss", new Date());
        const currentTime = parse(currentTimeInZone, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", new Date());
        const dayNumber = currentTime.getDay();

        if (! applicableDays.includes( dayNumber as DayOfWeek )){
          this.logger.debug(`${currentTime} is not in applicable days ${applicableDays}`)
          return false;
        }

        const isWithinInterval = isAfter(currentTime, sendingFromTime) && isBefore(currentTime, sendingToTime)

        this.logger.debug(`the current time in ${timeZone} is ${currentTime}`)
        if (!isWithinInterval){
            this.logger.debug(`${currentTime} not within the interval ${sendingFromTime} - ${sendingToTime}`)
        } else {
            this.logger.debug(`${currentTime} is within the interval ${sendingFromTime} - ${sendingToTime}`)
        }
        this.logger.log("")    
        return isWithinInterval;
    }

    filterValidMessages(message: ScheduledMessages):boolean { 
        try {
            return this.canSendMessage(
                message.sendingFrom,
                message.sendingTo,
                message.timezone,
                message.generatedMessage.campaign.dayOfWeek
            );
        } catch (error) {
            this.logger.error(`Error in filterValidMessages: ${error.message}`);
            return false;
        }
    }

    @Cron(CronExpression.EVERY_5_MINUTES)
    async runScheduledMessages(){
        
        const scheduledMessages = await this.getScheduledMessages();
        
        const hydratedMessages = scheduledMessages.filter(this.filterValidMessages.bind(this));

        let sent = 0;
        for(const message of hydratedMessages){
            this.logger.log(`Sending message ${message.generatedMessage.id} to ${message.to}`);
            
            const currentCampaignId = message.generatedMessage.campaign.parent.children[0].id;
            const mailbox = await this.threadManagerService.getNextMailbox( message.baseColumn.userOrganizationId, currentCampaignId )
            
            if(!mailbox){
                this.logger.error('No available mailboxes found for organization. skipping message. retrying again soon');
                continue;
            }
            
            const emailDto:EmailDto = {
                to: message.to,
                subject: message.generatedMessage.subject,
                message: message.generatedMessage.body,
                generatedMessage: message.generatedMessage
            }

            const response = await this.emailService.sendEmail(mailbox.id,emailDto)
            const generatedMessage = message.generatedMessage;

            const emailThread:EmailThreadDto = {
                threadId: response.threadId,
                mailboxAccount: response.mailboxAccount,
                generatedMessage: generatedMessage,
                sentTo: message.to
            }

            sent++;
            this.eventEmitter.emit(Events.EMAIL_SENT,emailThread)
            this.generatedMessageService.sendMessage(message.generatedMessage.id);
            this.markAsSent(message.id,new Date());
            this.eventEmitter.emit(Events.NOTIFY_JOB_EXECUTION,{
                campaignId: message.generatedMessage.campaignId,
                leadId: message.generatedMessage.leadId
            })
        }

        if (sent > 0){
            this.logger.log(`Sent messages: ${sent}`)
        }
    }
}