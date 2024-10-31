import { BadRequestException, forwardRef, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { MailService } from "../mail.service";
import { EmailThreads } from "./entities/emailThread.entity";
import { IsNull,MoreThanOrEqual, Not, Repository } from "typeorm";
import { In } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { EmailThreadCommunication } from "./entities/emailSentRec.entity";
import { EnrichmentService } from "../emailEnrichment.service";
import { MailboxAccount } from "../entities/mailboxAccount.entity";
import {format} from 'date-fns';
import { MailboxStatus } from "../dto/mailbox-status.dto";
import { ReplyEmailDto } from "../dto/reply-email.dto";
import { EmailService } from "../email.service";
import { EmailDto } from "../dto/email.dto";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { ClassificationType } from "src/modules/ai-communication/enum/classfication-type.enum";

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
    ) {}

    async getThreadForUser( userOrganizationIds:number[], classificationType?: ClassificationType ) {
        const queryBuilder = this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.generatedMessage', 'generatedMessage')
            .leftJoin('generatedMessage.lead', 'lead')
            .leftJoin('generatedMessage.campaign', 'campaign')
            .where('emailThreads.baseColumn.userOrganizationId IN (:...userOrganizationIds)', {userOrganizationIds});

        if (classificationType) {
            queryBuilder.andWhere('emailThreads.classificationType = :classificationType', {classificationType});
        }

        const threads = await queryBuilder
            .select([
                "emailThreads.threadId",
                "emailThreads.createdAt",
                "emailThreads.lastInteractedAt",
                "emailThreads.isRead",
                "emailThreads.classificationType",
                "generatedMessage.subject",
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

    @OnEvent(Events.MARK_AS_UNREAD)
    async markAsUnread({threadId, classificationType}: { threadId: string, classificationType?: ClassificationType }): Promise<void> {
        this.logger.log(`marking thread ${threadId} as unread`);
        await this.threadRepository.update({
            threadId: threadId
        }, {
            isRead: false,
            ...(classificationType && { classificationType })
        });
    }

    async getEmailsForThread(threadId: string) {
        const initialEmails = await this.threadRepository.findOne({
            where:{threadId},
            relations:['generatedMessage','mailboxAccount','generatedMessage.lead']
        })

        const emails = await this.emailThreadCommunicationRepository.find(
            {
                where:{
                    threadId,
                    body: Not(IsNull())
                },
                select:['isIncoming','body','createdAt','messageId']
            }
        );

        const response = [{
            isIncoming: false,
            body: Buffer.from(initialEmails.generatedMessage.body).toString('base64'),
            createdAt: initialEmails.createdAt,
            messageId: initialEmails.generatedMessage.id,
            sendFrom: initialEmails.mailboxAccount.email,
            sentTo: initialEmails.generatedMessage.lead.email
        },...emails]
        
        return response;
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

    async getValidMailboxes(userOrganizationId:number) {
        const mailboxes = await this.mailService.getMailboxesByUserOrganizationId(userOrganizationId);
        return mailboxes.filter(mailbox => mailbox.isActive)
        .filter(mailbox => mailbox.dailyCapacity > 0)
        .filter(mailbox => mailbox.status === MailboxStatus.ACTIVE);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    check(array:any[],message:string) {
        if(array.length === 0) {
            throw new BadRequestException(message);
        }
    }

    async getNextMailbox(userOrganizationId: number):Promise<MailboxAccount> {
        let mailboxes = await this.getValidMailboxes(userOrganizationId);

        this.check(mailboxes,"No available mailboxes! please add new mailboxes or activate existing ones!");

        const recentlyUsedMailboxes = await this.recentlyUsedMailboxes(userOrganizationId);
        mailboxes = mailboxes.filter(mailbox => !recentlyUsedMailboxes.includes(mailbox.id));
        
        this.logger.log("recently used mailboxes: ",recentlyUsedMailboxes.length)
        this.check(mailboxes,"All your mailboxes are recently used! please wait and try again later. You can also schedule your emails");

        const capacity = await this.checkCapacity(mailboxes.map(mailbox => mailbox.id));
        
        const mailboxIdSelected = this.selectRendomFromArray(capacity);
        this.logger.log("selected mailbox: ",mailboxIdSelected)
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

        return capacityUsed.map(mailbox => mailbox.mailboxId);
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
        return recentlyUsed.map(mailbox => mailbox.mailboxId);
    }

    async getThreadByGeneratedMessageId(generatedMessageId: number) {
        return this.threadRepository.find(
            {
                where:{
                    generatedMessage : {id: generatedMessageId}
                },
                relations:[
                    'generatedMessage',
                    'generatedMessage.campaign',
                    'generatedMessage.campaign.campaignSettings',
                    'generatedMessage.followups',
                    'mailboxAccount'
                ]
            }
        );
    }

    async countThreadsByMailbox(mailboxId: number): Promise<number> {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return this.threadRepository.count({
            where: {
                mailboxAccount: { id: mailboxId },
                createdAt: MoreThanOrEqual(today)
            }
        });
    }

    async replyToThread(replyEmailDto:ReplyEmailDto) {
        const thread = await this.threadRepository.findOne({
            where:{
                threadId:replyEmailDto.threadId
            },
            relations:['mailboxAccount','generatedMessage']
        });

        if(!thread) {
            throw new NotFoundException("Thread not found!");
        }
        const email:EmailDto ={
            to:thread.sentTo,
            message:replyEmailDto.reply,
            generatedMessage:thread.generatedMessage,
            subject:thread.generatedMessage.subject,
            threadId:thread.threadId
        } 

        const sentEmail = await this.emailService.sendEmail(thread.mailboxAccountId,email);

        return sentEmail;
    }
}