import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Cron, CronExpression } from "@nestjs/schedule";
import { DayOfWeek } from "src/modules/campaign-v2/entities/campaign.enum";
import { CreateCommunicationDto } from "src/modules/communication/dto/communication.dto";
import { EmailDto } from "src/modules/mail/dto/email.dto";
import { EmailService } from "src/modules/mail/email.service";
import { ContentType } from "src/modules/content/entities/content.entity";
import { CommonUtils } from "src/utils/common-utils";
import * as cityTimezone from 'city-timezones';
import { ScheduleMailRepository } from "../repository/schedule-mail.repository";
import { ScheduledMail } from "../entity/schedule-mail.entity";
import { Events } from "src/events/events.enum";
import { parse, isAfter, isBefore } from 'date-fns';
import Fuse from "fuse.js";
import { formatInTimeZone  } from 'date-fns-tz';
import { ScheduleStatus } from "../enum/schedule-status.enum";
import { CreateScheduleDto } from "../dto/create-schedule.dto";
import { CreateScheduleMessageV2Dto } from "../dto/create-schedule.mail-v2.dto";
import { LeadManagementService } from "../../lead-management/platform/service/leadManagement.service";
import { MailService } from "src/modules/mail/mail.service";
import { CommunicationService } from "src/modules/communication/service/communication.service";
import { PaginateQuery } from "nestjs-paginate";
import { ScheduledContentDto, ScheduledMailDto } from "../dto/scheduled-mail.dto";
import { PaginationDto } from "../dto/pagination.dto";
import { ReplyEmailDto } from "src/modules/mail/dto/reply-email.dto";

@Injectable()
export class ScheduleMailService {
    logger = new Logger('ScheduleMailService');
    
    constructor(
        private readonly mailService: MailService,
        private readonly emailService: EmailService,
        private readonly eventEmitter: EventEmitter2,
        private readonly scheduleRepository: ScheduleMailRepository,
        private readonly organizationLeadService: LeadManagementService,
        private readonly communicationService: CommunicationService
    ){} 

    async getScheduledMessagesByUserOrganizationIds(userOrganizationIds: number[], query: PaginateQuery): Promise<ScheduledMailDto[]> {
        const organizationLeads = await this.organizationLeadService.getOrganizationLeadsByUserOrganizationIdsWithScheduledContent(userOrganizationIds, query);
        const returnData:ScheduledMailDto[] = [];

        for(const organizationLead of organizationLeads) {
            const contents:ScheduledContentDto[] = [];

            for(const content of organizationLead.contents){
                contents.push({
                    type: content.type,
                    body: content.body,
                    subject: content.subject
                });
            }

            returnData.push({
                organizationLeadId: organizationLead.id,
                name: `${organizationLead.lead.firstName} ${organizationLead.lead.lastName}`.trim(),
                photoURL: organizationLead.lead.photoURL,
                content: contents
            });
        }

        return returnData;
    }

    getTimezone(country:string,city?:string):string{
        const timezonesInState = cityTimezone.findFromCityStateProvince(country);
        const cities = timezonesInState.map(timezone => timezone.city);
        var timezone:cityTimezone.CityData[];

        if (city){
            const fuse = new Fuse(cities, { includeScore: true });
            const result = fuse.search(city);
            if (result.length > 0){
                timezone = timezonesInState.filter(timezone => timezone.city === result[0].item);
            }
             else {
                timezone = timezonesInState;
            }
        }

        return timezone[0].timezone
    }

    @OnEvent(Events.EMAIL_HANDLER_FOR_ORGANIZATION_LEAD)
    async createSchedule(schedule:CreateScheduleMessageV2Dto):Promise<ScheduledMail>{
        const { contentId, organizationLeadId } = schedule;
        const { campaign, lead } = await this.organizationLeadService.getOrganizationLeadByOrganizationLeadId(organizationLeadId);
    
        if (!contentId){
            throw new BadRequestException('contentId is required');
        }

        const timezone = this.getTimezone(lead.country,lead.city);

        const scheduleDto:CreateScheduleDto = {
            sendingTo: lead.email,
            contentId: contentId,
            timezone: timezone,
            status: ScheduleStatus.SCHEDULED,
        } 

        const scheduledMessage = this.scheduleRepository.createSchedule(scheduleDto);
        const scheduledMessageWithUserOrganization = CommonUtils.addUserOrganizationId(scheduledMessage,campaign.baseColumn.userOrganizationId);

        return this.scheduleRepository.saveSchedule(scheduledMessageWithUserOrganization);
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

    async markAsSent(scheduleId:number,sentAt:Date):Promise<void>{
        const message:Partial<ScheduledMail> ={
            sentAt:sentAt,
            status:ScheduleStatus.SENT
        }
        this.scheduleRepository.updateScheduleMessageById(scheduleId,message);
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

    filterValidMessages(message: ScheduledMail):boolean { 
        try {
            const { allowSendingFrom, allowSendingTo, dayOfWeek } = message.content.organizationLead.campaign;
            return this.canSendMessage(
                allowSendingFrom,
                allowSendingTo,
                message.timezone,
                dayOfWeek
            );
        } catch (error) {
            this.logger.error(`Error in filterValidMessages: ${error instanceof Error ? error.message : String(error)}`);
            return false;
        }
    }

    @Cron(CronExpression.EVERY_5_MINUTES)
    async runScheduledMessages(){
        
        const scheduledMessages = await this.scheduleRepository.findActiveScheduledMessages();
        
        const hydratedMessages = scheduledMessages.filter(this.filterValidMessages.bind(this));

        let sent = 0;

        for(const message of hydratedMessages){
            try {

                let mailboxId:number;
                let threadId:string;
    
                this.logger.log(`Sending content ${message.content.id} to ${message.sendingTo}`);
                
                const currentCampaignId = message.content.organizationLead.campaign.parent.children[0].id;
    
    
                const communication = await this.communicationService.getThreadIdByOrganizationLeadId(message.content.organizationLead.id);
    
                mailboxId = communication?.mailboxId;
                threadId = communication?.threadId;
    
                if( ! mailboxId && ! threadId){
                    const mailbox = await this.mailService.getNextMailbox( message.baseColumn.userOrganizationId, currentCampaignId )
                
                    if(!mailbox){
                        this.logger.error('No available mailboxes found for organization. skipping message. retrying again soon');
                        continue;
                    }
    
                    mailboxId = mailbox.id;
                }
    
                const emailDto:EmailDto = {
                    to: message.sendingTo,
                    subject: message.content.subject,
                    message: message.content.body,
                    ...(threadId && { threadId })
                }
    
                const response = await this.emailService.sendEmail(mailboxId,emailDto)
    
                const communicationData: CreateCommunicationDto = {
                    organizationLeadId: message.content.organizationLead.id,
                    metadata: {
                        messageId: response.messageId,
                        threadId: response.threadId,
                        mailboxId: mailboxId
                    },
                    body: message.content.body,
                    type: ContentType.EMAIL,
                    isIncoming: false,
                    subject: message.content.subject
                }
    
                this.markAsSent(message.id,new Date());
                this.eventEmitter.emit(Events.NOTIFY_JOB_EXECUTION,{
                    campaignId: message.content.organizationLead.campaignId,
                    leadId: message.content.organizationLead.leadId
                })

                await this.eventEmitter.emitAsync(Events.CREATE_COMMUNICATION, communicationData);
    
                //TODO: MARK CONTENT AS SENT

                sent++;
            } catch (error) {
                this.logger.error(`Error in runScheduledMessages: ${error instanceof Error ? error.message : String(error)}`);
                continue;
            }
        if (sent > 0){
                this.logger.log(`Sent messages: ${sent}`)
            }
        }
    }

    async getPaginatedScheduledMessagesByUserOrganizationIds(userOrganizationIds: number[],query: PaginationDto){
        return this.scheduleRepository.getScheduledMessagesByUserOrganizationIds(userOrganizationIds,query);
    }

    async sendReplyToMessages(userOrganizationIds: number[],body: ReplyEmailDto){
        const { threadId, reply } = body;

        const communication = await this.communicationService.getCommunicationByThreadId(userOrganizationIds,threadId)

        if (!communication){
            throw new BadRequestException('Communication not found');
        }

        const  { mailboxId } = communication;
        const emailDto:EmailDto = {
            to: communication.organizationLead.lead.email,
            subject: communication.subject || 'Re: No Subject',
            message: reply,
            threadId: threadId
        }

        const response = await this.emailService.sendEmail(communication.mailboxId,emailDto);

        const communicationData: CreateCommunicationDto = {
            organizationLeadId: communication.organizationLead.id,
            metadata: {
                messageId: response.messageId,
                threadId: response.threadId,
                mailboxId: mailboxId
            },
            body: reply,
            type: ContentType.EMAIL,
            isIncoming: false,
            subject: communication.subject || 'Re: No Subject'
        }
        
        await this.communicationService.createCommunication(communicationData);
    }
}
