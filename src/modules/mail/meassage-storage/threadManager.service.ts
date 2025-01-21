import { BadRequestException, forwardRef, Inject, Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import { MailService } from "../mail.service";
import { EmailThreads } from "./entities/emailThread.entity";
import { IsNull, Not, Repository } from "typeorm";
import { In } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { EmailThreadCommunication } from "./entities/emailSentRec.entity";
import { EnrichmentService } from "../emailEnrichment.service";
import { MailboxAccount } from "../entities/mailboxAccount.entity";
import {format} from 'date-fns';
import { MailboxStatus } from "../dto/mailbox-status.dto";
// import { ReplyEmailDto } from "../dto/reply-email.dto";
import { EmailService } from "../email.service";
// import { EmailDto } from "../dto/email.dto";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { ClassificationType } from "src/modules/ai-communication/enum/classfication-type.enum";
import { LeadManagementService } from "src/modules/lead-management/leadManagement.service";

@Injectable()
export class ThreadManagerService {

    logger = new Logger(ThreadManagerService.name);

    constructor(        
        @Inject(forwardRef(() => MailService))
        private mailService: MailService,

        @Inject(EnrichmentService)
        private emailEnrichmentService: EnrichmentService,

        @Inject(EmailService)
        private emailService: EmailService,

        @InjectRepository(EmailThreads)
        private threadRepository: Repository<EmailThreads>,

        @InjectRepository(EmailThreadCommunication)
        private emailThreadCommunicationRepository: Repository<EmailThreadCommunication>,

        @Inject(LeadManagementService)
        private leadManagementService: LeadManagementService
    ) {}

    async getThreadForUser( userOrganizationIds:number[], classificationTypes?: ClassificationType[] ) {
        const queryBuilder = this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.generatedMessage', 'generatedMessage')
            .leftJoin('generatedMessage.lead', 'lead')
            .leftJoin('generatedMessage.campaign', 'campaign')
            .where('emailThreads.baseColumn.userOrganizationId IN (:...userOrganizationIds)', {userOrganizationIds});

        if ( classificationTypes?.length) {
            queryBuilder.andWhere('emailThreads.classificationType  IN (:...classificationTypes)', {classificationTypes});
        }

        const threads = await queryBuilder
            .select([
                "emailThreads.threadId",
                "emailThreads.createdAt",
                "emailThreads.lastInteractedAt",
                "emailThreads.isRead",
                "emailThreads.classificationType",
                "generatedMessage.subject",
                "generatedMessage.id",
                "lead.id",
                "lead.firstName",
                "lead.lastName",
                "lead.email",
                "lead.photoURL"
            ])
            .orderBy('emailThreads.lastInteractedAt', 'DESC')
            .getMany();

        return threads;
    }

    async markAsRead(threadId: string): Promise<void> {
        await this.threadRepository.update({
            threadId: threadId
        }, {
            isRead: true
        });
    }

    @OnEvent(Events.UPDATE_THREAD)
    async updateThread({threadId, classificationType, isIncoming}: { threadId: string, classificationType: ClassificationType, isIncoming:boolean }): Promise<void> {
        this.logger.log(`updating thread ${threadId} with classificationType: ${classificationType} and isIncoming: ${isIncoming}`);


        await this.threadRepository.update({
            threadId: threadId
        }, {
            ...(classificationType && { classificationType }),
            isRead: !isIncoming
        }).catch((error)=>{
            throw new InternalServerErrorException(error);
        })
    }

    async getEmailsForThread(threadId: string) {
       return this.emailThreadCommunicationRepository.find(
            {
                where:{
                    threadId,
                    body: Not(IsNull())
                },
                relations:{
                    thread:{
                        mailboxAccount:true
                    }
                },
                select:{
                    isIncoming:true,
                    body:true,
                    createdAt:true,
                    messageId:true,
                    thread:{
                        id:true,
                        sentTo:true,
                        isRead:true,
                        lastInteractedAt:true,
                        classificationType:true,
                        threadId:true,
                        mailboxAccount:{
                            email:true
                        }
                    }
                },
                order: { 
                    createdAt: 'ASC'
                }
            }
        );
    }

    async getEmailsForThreads(threadIds: string[]) {
        const threads = await this.threadRepository.find({where:{threadId:In(threadIds)}});
        return this.emailEnrichmentService.enrichThreads(threads);
    }

    async checkNewAdded(organizationId: number) {
        const allOrganizationMailboxes = await this.mailService.getMailboxes(organizationId)
        const allUsedMailboxes = await this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .leftJoin('mailboxAccount.organization', 'organization')
            .select("mailboxAccount.id", "mailboxId")
            .where('organization.id = :organizationId', {organizationId})
            .groupBy('mailboxAccount.id')
            .getRawMany()
        
        const usedMailboxIds = allUsedMailboxes.map(mailbox => mailbox.mailboxId);
        const availableMailboxIds = allOrganizationMailboxes.filter(mailbox => !usedMailboxIds.includes(mailbox.id));
        
        return availableMailboxIds;
    }

    async getValidMailboxes(userOrganizationId:number, campaignId:number) {
        const mailboxes = await this.mailService.getMailboxesByUserOrganizationId(userOrganizationId, campaignId);
        return mailboxes.filter(mailbox => mailbox.isActive)
        .filter(mailbox => mailbox.dailyCapacity > 0)
        .filter(mailbox => mailbox.status === MailboxStatus.ACTIVE);
    }

    check(array:number[],message:string) {
        if(array.length === 0) {
            throw new BadRequestException(message);
        }
    }

    async validateMailboxes(mailboxesIds:number[] , userOrganizationId:number){
        const recentlyUsedMailboxes = await this.recentlyUsedMailboxes(userOrganizationId);
        mailboxesIds = mailboxesIds.filter(mailboxId => ! recentlyUsedMailboxes.includes( mailboxId ));
        
        this.logger.log("recently used mailboxes: ",recentlyUsedMailboxes.length)
        this.check(mailboxesIds,"All your mailboxes are recently used! please wait and try again later. You can also schedule your emails");

        const mailboxesIdsWRTCapacity = await this.checkCapacity(mailboxesIds);
        
        this.check(mailboxesIdsWRTCapacity,"All your mailboxes are at full capacity! please wait and try again later. You can also schedule your emails");

        return mailboxesIdsWRTCapacity;
    }

    async getNextMailbox(userOrganizationId: number, campaignId:number ):Promise<MailboxAccount> {
        let mailboxes = await this.getValidMailboxes(userOrganizationId , campaignId);
        const mailboxesIds = mailboxes.map(mailbox => mailbox.id);

        this.check(mailboxesIds,"No available mailboxes! please add new mailboxes or activate existing ones!");

        const validMailboxes = await this.validateMailboxes(mailboxesIds, userOrganizationId);

        const mailboxIdSelected = this.selectRendomFromArray(validMailboxes);

        return this.mailService.getMailboxById(mailboxIdSelected);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    selectRendomFromArray(array:any[]) {
        return array[Math.floor(Math.random() * array.length)];
    }

    async checkCapacity(mailboxIds:number[]){
        const mailboxesUsedQuery = this.threadRepository
            .createQueryBuilder('emailThreads')
            .select("emailThreads.mailboxAccountId", "mailboxId")
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .where('emailThreads.mailboxAccountId IN (:...mailboxIds)', {mailboxIds})
            .andWhere('DATE(emailThreads.createdAt) = current_date')
            .groupBy('emailThreads.mailboxAccountId')
        
        const mailboxRecentlyUsed = await mailboxesUsedQuery.getCount()
        this.logger.log(`mailboxes used today: ${mailboxRecentlyUsed}`)
        if (mailboxRecentlyUsed === 0) {
            return mailboxIds;
        }

        const capacityUsed = await mailboxesUsedQuery
            .having('COUNT(emailThreads.id) < MAX(mailboxAccount.dailyCapacity)')
            .getRawMany();

        return capacityUsed.map(mailbox => mailbox.mailboxId) as number[];
    }

    async recentlyUsedMailboxes(userOrganizationId:number) {
        const currentTime = new Date();
        const minutes = 5
        const compareDate = format(new Date(currentTime.getTime() - minutes * 60000),'yyyy-MM-dd HH:mm:ss.SSSSSS')

        const recentlyUsedQuery = this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .select("mailboxAccount.id", "mailboxId")
            .where('mailboxAccount.baseColumn.userOrganizationId = :userOrganizationId', { userOrganizationId })
            .andWhere('emailThreads.createdAt > :date', {date: compareDate} )
            .groupBy('mailboxAccount.id')
        
        const recentlyUsed = await recentlyUsedQuery.getRawMany();
        return recentlyUsed.map(mailbox => mailbox.mailboxId) as number[];
    }

    // async getThreadByGeneratedMessageId(generatedMessageId: number) {
    //     return this.threadRepository.findOne(
    //         {
    //             where:{
    //                 generatedMessage : {id: generatedMessageId}
    //             },
    //             relations:[
    //                 'generatedMessage',
    //                 'generatedMessage.campaign',
    //                 'generatedMessage.campaign.campaignSettings',
    //                 'generatedMessage.followups',
    //                 'mailboxAccount'
    //             ]
    //         }
    //     );
    // }

    // async replyToThread(replyEmailDto:ReplyEmailDto) {
    //     const thread = await this.threadRepository.findOne({
    //         where:{
    //             threadId:replyEmailDto.threadId
    //         },
    //         relations:['mailboxAccount','generatedMessage']
    //     });

    //     if(!thread) {
    //         throw new NotFoundException("Thread not found!");
    //     }
    //     const email:EmailDto ={
    //         to:thread.sentTo,
    //         message:replyEmailDto.reply,
    //         generatedMessage:thread.generatedMessage,
    //         subject:thread.generatedMessage.subject,
    //         threadId:thread.threadId
    //     } 

    //     const sentEmail = await this.emailService.sendEmail(thread.mailboxAccountId,email);

    //     return sentEmail;
    // }

    // async getOrganizationLeadThreadDetails(organizationLeadId: number) {
    //     const thread = await this.threadRepository.findOne({
    //             where: {
    //                 generatedMessage: {
    //                     campaign: {
    //                         organizationLeads: {
    //                             id: organizationLeadId
    //                         }
    //                     }
    //                 }
    //             },
    //             select:{
    //                 id: true,
    //                 isRead: true,
    //                 sentTo: true,
    //                 classificationType: true,
    //                 lastInteractedAt: true,
    //                 mailboxAccountId: true,
    //                 generatedMessage: {
    //                     id: true,
    //                     subject: true,
    //                     campaign: {}
    //                 }
    //             },
    //             relations:{
    //                 generatedMessage: true
    //             },
    //             order:{
    //                 lastInteractedAt: "DESC"
    //             }
    //         });

    //     return thread;
    // }

    // async getThreadsByOrganizationLeadId(organizationLeadId: number) {
    //     const threads = await this.threadRepository.find({
    //         where: {
    //             generatedMessage: {
    //                 campaign: {
    //                     organizationLeads: {
    //                         id: organizationLeadId
    //                     }
    //                 }
    //             }
    //         },
    //         relations: {
    //             communications: true,
    //             generatedMessage: {
    //                 campaign: true
    //             }
    //         },
    //         select: {
    //             id: true,
    //             threadId: true,
    //             sentTo: true,
    //             isRead: true,
    //             classificationType: true,
    //             generatedMessage:{
    //                 id: true,
    //                 subject: true,
    //                 campaign: {}
    //             },
    //             communications: {
    //                 id: true,
    //                 body: true,
    //                 isIncoming: true,
    //                 thread: {
    //                     id: true,
    //                 }
    //             }
    //         }
    //     });

    //     return threads;
    // }
} 