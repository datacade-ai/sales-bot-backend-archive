import { Injectable,Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { EmailThreadCommunication } from "./entities/emailSentRec.entity";
import { EmailThreads } from "./entities/emailThread.entity";
import { EmailSentRecDto } from "./dto/emailSentRec.dto";
import { EmailThreadDto } from "./dto/emailThread.dto";
import { Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { ChannelsEnum} from "src/modules/lead-management/entities/leadCommunication.entity";
import { CreateLeadCommunicationDto } from "src/modules/lead-management/dto/lead-communication.dto";
import { LeadManagementService } from "src/modules/lead-management/leadManagement.service";
import { CommonUtils } from "src/utils/common-utils";
import { AiCommunicationService } from "src/modules/ai-communication/aiCommunication.service";
import { ClassificationType } from "src/modules/ai-communication/enum/classfication-type.enum";
import { ScheduleFollowUpDto } from "src/modules/generated-email-management/dto/schedule-follow-up.dto";
import { BOUNCED_EMAIL, BOUNCED_EMAIL_SENDER } from "src/common/constants";
import { LeadRepliedDto } from "src/modules/lead-management/dto/lead-replied.dto";
@Injectable()
export class EmailStorage{

    private logger: Logger = new Logger(EmailStorage.name);

    constructor(
        @InjectRepository(EmailThreadCommunication)
        private readonly emailSentRecRepository: Repository<EmailThreadCommunication>,

        @InjectRepository(EmailThreads)
        private readonly emailThreadRepository: Repository<EmailThreads>,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,

        @Inject(LeadManagementService)
        private readonly leadManagementService: LeadManagementService,

        @Inject(AiCommunicationService)
        private readonly aiCommunicationService: AiCommunicationService
    ){}

    @OnEvent(Events.EMAIL_SENT)
    async createThread(threadDto: EmailThreadDto): Promise<EmailThreads>{
        const { baseColumn:{ userOrganizationId} } = threadDto.generatedMessage
        const thread = this.emailThreadRepository.create(threadDto);
        const threadWithUserOrganization = CommonUtils.addUserOrganizationId(thread, userOrganizationId);
        const savedThread = await this.emailThreadRepository.save(threadWithUserOrganization);
        const scheduleFollowUpDto:ScheduleFollowUpDto = {
            generatedMessageId: threadDto.generatedMessage.id,
            order: 1,
            dateAtWhichLastMessageWasSent: savedThread.createdAt
        }

        this.eventEmitter.emit(Events.SCHEDULE_FOLLOWUP, scheduleFollowUpDto);
        return savedThread;
    }

    async createSentRec(sentRecDto: EmailSentRecDto, senderEmail: string): Promise<EmailThreadCommunication> {
        let mailClassfication: ClassificationType = null;
        const sentRec = this.emailSentRecRepository.create(sentRecDto);

        const existingMessage = await this.emailSentRecRepository.findOne({ where: { messageId: sentRecDto.messageId } });

        if (existingMessage && existingMessage.body) {
            this.logger.debug(`Message not saved to db: message already exists. MessageId: ${sentRecDto.messageId}`);
            return null;
        }

        if(sentRecDto.isIncoming){            
            if(senderEmail === BOUNCED_EMAIL_SENDER ){
                mailClassfication = ClassificationType.BOUNCED;
                sentRec.body = Buffer.from(BOUNCED_EMAIL).toString('base64');
            } else {
                const bodyInString = CommonUtils.decodeEmailBody(sentRecDto.body);
                mailClassfication =  await this.aiCommunicationService.classifyEmail(bodyInString);
            }

            sentRec.classificationType = mailClassfication;
        }

        if (existingMessage) {
            if (!existingMessage.body && sentRecDto.body) {
                await this.emailSentRecRepository.update(
                    { messageId: sentRecDto.messageId },
                    { 
                        body: sentRecDto.body,
                        classificationType: mailClassfication
                    }
                );

                this.logger.debug(`Message body updated to db from null: ${sentRecDto.messageId}`);
                return existingMessage;
            }
            this.logger.debug(`Message not saved to db: message already exists. MessageId: ${sentRecDto.messageId}`);
            return null;
        }
  
        const newMessage = await this.emailSentRecRepository.save(sentRec);
        this.updateLastInteractedAt(sentRecDto.threadId, newMessage.createdAt);

        const organizationLead = await this.getOrganizationLead(sentRecDto.threadId);
        const leadCommunicationDto:CreateLeadCommunicationDto = {
            ...organizationLead,
            channel:ChannelsEnum.EMAIL,
            isIncoming:sentRecDto.isIncoming,
        }
        
        this.eventEmitter.emit(Events.LEAD_COMMUNICATED, leadCommunicationDto);
        this.eventEmitter.emit(Events.UPDATE_THREAD, { threadId: sentRecDto.threadId, classificationType: mailClassfication , isIncoming: sentRecDto.isIncoming });

        if(sentRecDto.isIncoming && mailClassfication !== ClassificationType.BOUNCED){
            const payload: LeadRepliedDto = {
                generatedMessageId: sentRecDto.generatedMessageId,
                subject: sentRecDto.subject
            }

            this.eventEmitter.emit(Events.RECIEVED_NOTIFICATION, payload);
        }
        
        return newMessage;
    }

    async getThread(threadId: string): Promise<EmailThreads>{
        return this.emailThreadRepository.findOne({
            where: {threadId},
            relations:['mailboxAccount','generatedMessage']
        });
    }

    async getThreadByEmails(recipientEmail: string, senderEmail: string): Promise<EmailThreads>{
        const thread = await this.emailThreadRepository.findOne({
            where: {
                mailboxAccount: {
                    email: recipientEmail
                },
                sentTo: senderEmail
            },
            relations: ['mailboxAccount', 'generatedMessage'],
            order: {
                createdAt: 'DESC'
            }
        });
        return thread;
    }

    async updateLastInteractedAt(threadId: string, lastInteractedAt: Date): Promise<void> {
        await this.emailThreadRepository.update({
            threadId: threadId
        }, {
            lastInteractedAt: lastInteractedAt
        });
    }

    async getOrganizationLead(threadId: string){
        const thread = await this.emailThreadRepository.findOne({
            where: {threadId},
            relations:[
                'mailboxAccount',
                'generatedMessage',
                'generatedMessage.lead',
                'mailboxAccount.organization',
                'generatedMessage.lead.recipientCompany'
            ]
        });

        const organization = thread.mailboxAccount.organization;
        const organizationLead = await this.leadManagementService.getLeadOrganization(organization.id,thread.generatedMessage.lead.id);
        return {
            organizationLeadId: organizationLead.id,
            recipientCompanyId: thread.generatedMessage.lead.recipientCompany.id
        };
    }
}
