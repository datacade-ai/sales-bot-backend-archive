// import { Injectable,Inject, Logger, BadRequestException} from "@nestjs/common";
// import { Cron, CronExpression } from "@nestjs/schedule";
// import { ThreadManagerService } from "../mail/meassage-storage/threadManager.service";
// import { EmailService } from "../mail/email.service";
// import { EmailDto } from "../mail/dto/email.dto";
// import { EventEmitter2 } from "@nestjs/event-emitter";
// import { Events } from "src/events/events.enum";
// import * as cityTimezone from 'city-timezones';
// import { formatInTimeZone  } from 'date-fns-tz';
// import { parse, isAfter, isBefore } from 'date-fns';
// import Fuse from "fuse.js";
// import { CreateScheduleDto } from "./dto/create-schedule.dto";
// import { ScheduleStatus } from "./dto/scheduleStatus.enum";
// import { ScheduledMessages } from "./entities/scheduledMessages.entity";
// import { CommonUtils } from "src/utils/common-utils";
// import { DayOfWeek } from "../campaign-v2/entities/campaign.enum";
// import { CreateScheduleMessageV2Dto } from "./dto/create-schedule-messageV2.dto";
// import { ScheduleRepository } from "./repository/schedule.repository";
// import { CreateCommunicationDto } from "../communication/dto/communication.dto";
// import { NodeType } from "../workflow-management/dto/create-workflow.dto";

// @Injectable()
// export class SchedulingService {
//     logger = new Logger('SchedulingService');
    
//     constructor(
//         @Inject(ThreadManagerService)
//         private readonly threadManagerService: ThreadManagerService,

//         @Inject(EmailService)
//         private readonly emailService: EmailService,

//         @Inject(EventEmitter2)
//         private readonly eventEmitter: EventEmitter2,

//         private readonly scheduleRepository: ScheduleRepository 
//     ){}

//     getTimezone(country:string,city?:string):string{
//         const timezonesInState = cityTimezone.findFromCityStateProvince(country);
//         const cities = timezonesInState.map(timezone => timezone.city);
//         var timezone:cityTimezone.CityData[];
        
//         if (city){
//             const fuse = new Fuse(cities, { includeScore: true });
//             const result = fuse.search(city);
//             timezone = timezonesInState.filter(timezone => timezone.city === result[0].item);
//         } else {
//             timezone = timezonesInState;
//         }
//         return timezone[0].timezone
//     }

//     async createSchedule(schedule:CreateScheduleMessageV2Dto):Promise<ScheduledMessages>{
//         const { contentId, campaign, lead } = schedule;
    
//         if (!contentId){
//             throw new BadRequestException('contentId is required');
//         }

//         const from = campaign.allowSendingFrom
//         const to = campaign.allowSendingTo
//         const timezone = this.getTimezone(lead.country,lead.city);

//         const scheduleDto:CreateScheduleDto = {
//             to: lead.email,
//             contentId: contentId,
//             timezone: timezone,
//             status: ScheduleStatus.SCHEDULED,
//             sendingFrom: from,
//             sendingTo: to,
//             organizationId: campaign.baseColumn.userOrganization.organization.id
//         } 

//         const scheduledMessage = this.scheduleRepository.createSchedule(scheduleDto);
//         const scheduledMessageWithUserOrganization = CommonUtils.addUserOrganizationId(scheduledMessage,campaign.baseColumn.userOrganizationId);

//         return this.scheduleRepository.saveSchedule(scheduledMessageWithUserOrganization);
//     }

//     timeStringFromDate(date:Date):string{
//         const timeString = date.toLocaleTimeString('en-GB', { // 'en-GB' ensures 24-hour format
//             hour: '2-digit',
//             minute: '2-digit',
//             second: '2-digit',
//             hour12: false // Use 24-hour format
//           });
//         return timeString;
//     }

//     async markAsSent(scheduleId:number,sentAt:Date):Promise<void>{
//         const message:Partial<ScheduledMessages> ={
//             sentAt:sentAt,
//             status:ScheduleStatus.SENT
//         }
//         this.scheduleRepository.updateScheduleMessageById(scheduleId,message);
//     }

//     canSendMessage(
//         from: string,
//         to: string,
//         timeZone: string,
//         applicableDays: DayOfWeek[]
//     ): boolean {
//         // Get the current time in UTC
//         const currentUtcTime = new Date().toISOString()
//         const currentTimeInZone = formatInTimeZone(currentUtcTime,  timeZone, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");
//         const currentDateInZone = formatInTimeZone(currentUtcTime,  timeZone, "yyyy-MM-dd");

//         const sendingFromTime = parse(`${currentDateInZone} ${from}`, "yyyy-MM-dd HH:mm:ss", new Date());
//         const sendingToTime = parse(`${currentDateInZone} ${to}`, "yyyy-MM-dd HH:mm:ss", new Date());
//         const currentTime = parse(currentTimeInZone, "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", new Date());
//         const dayNumber = currentTime.getDay();

//         if (! applicableDays.includes( dayNumber as DayOfWeek )){
//           this.logger.debug(`${currentTime} is not in applicable days ${applicableDays}`)
//           return false;
//         }

//         const isWithinInterval = isAfter(currentTime, sendingFromTime) && isBefore(currentTime, sendingToTime)

//         this.logger.debug(`the current time in ${timeZone} is ${currentTime}`)
//         if (!isWithinInterval){
//             this.logger.debug(`${currentTime} not within the interval ${sendingFromTime} - ${sendingToTime}`)
//         } else {
//             this.logger.debug(`${currentTime} is within the interval ${sendingFromTime} - ${sendingToTime}`)
//         }
//         this.logger.log("")    
//         return isWithinInterval;
//     }

//     filterValidMessages(message: ScheduledMessages):boolean { 
//         try {
//             return this.canSendMessage(
//                 message.sendingFrom,
//                 message.sendingTo,
//                 message.timezone,
//                 message.content.organizationLead.campaign.dayOfWeek
//             );
//         } catch (error) {
//             this.logger.error(`Error in filterValidMessages: ${error.message}`);
//             return false;
//         }
//     }

//     @Cron(CronExpression.EVERY_5_MINUTES)
//     async runScheduledMessages(){
        
//         const scheduledMessages = await this.scheduleRepository.findActiveScheduledMessages();
        
//         const hydratedMessages = scheduledMessages.filter(this.filterValidMessages.bind(this));

//         let sent = 0;
//         for(const message of hydratedMessages){
//             this.logger.log(`Sending content ${message.content.id} to ${message.to}`);
            
//             const currentCampaignId = message.content.organizationLead.campaign.parent.children[0].id;
//             const mailbox = await this.threadManagerService.getNextMailbox( message.baseColumn.userOrganizationId, currentCampaignId )
            
//             if(!mailbox){
//                 this.logger.error('No available mailboxes found for organization. skipping message. retrying again soon');
//                 continue;
//             }

//             const emailDto:EmailDto = {
//                 to: message.to,
//                 subject: message.content.subject,
//                 message: message.content.body
//             }

//             const response = await this.emailService.sendEmail(mailbox.id,emailDto)

//             const communicationData: CreateCommunicationDto = {
//                 organizationLeadId: message.content.organizationLead.id,
//                 metadata: {
//                     messageId: response.messageId,
//                     threadId: response.threadId,
//                     mailboxId: mailbox.id
//                 },
//                 body: message.content.body,
//                 type: NodeType.EMAIL,
//                 isIncoming: false,
//                 subject: message.content.subject
//             }

//             this.markAsSent(message.id,new Date());
//             this.eventEmitter.emit(Events.NOTIFY_JOB_EXECUTION,{
//                 campaignId: message.content.organizationLead.campaignId,
//                 leadId: message.content.organizationLead.leadId
//             })
//             this.eventEmitter.emit(Events.CREATE_COMMUNICATION, communicationData);

//             //TODO: MARK CONTENT AS SENT
//             sent++;
//         }

//         if (sent > 0){
//             this.logger.log(`Sent messages: ${sent}`)
//         }
//     }
// }