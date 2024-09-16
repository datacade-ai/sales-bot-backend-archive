import { forwardRef, Inject, Injectable, Logger } from "@nestjs/common";
import { EmailThreadDto } from "./dto/emailThread.dto";
import { EmailSentRecDto } from "./dto/emailSentRec.dto";
import { UsersService } from "../../home/redacted";
import { MailService } from "../mail.service";
import { EmailThreads } from "./entities/emailThread.entity";
import { IsNull, LessThanOrEqual, MoreThanOrEqual, Not, Repository } from "typeorm";
import { In } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { EmailThreadCommunication } from "./entities/emailSentRec.entity";
import { EnrichmentService } from "../emailEnrichment.service";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { MailboxAccount } from "../entities/mailboxAccount.entity";
import {format} from 'date-fns';

@Injectable()
export class ThreadManagerService {

    logger = new Logger(ThreadManagerService.name);

    constructor(
        @Inject(UsersService)
        private userService:UsersService,
        
        @Inject(forwardRef(() => MailService))
        private mailService: MailService,

        @Inject(EnrichmentService)
        private emailEnrichmentService: EnrichmentService,

        @InjectRepository(EmailThreads)
        private threadRepository: Repository<EmailThreads>,

        @InjectRepository(EmailThreadCommunication)
        private emailThreadCommunicationRepository: Repository<EmailThreadCommunication>,
    ) {}

    async getThreadForUser(user:PayloadDto) {
        const organization = user.organizationIds[0];
        const mailboxes = await this.mailService.getMailboxes(organization.id)
        const mailboxIds = mailboxes.map(mailbox => mailbox.id);

        const threads = this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.generatedMessage', 'generatedMessage')
            .leftJoin('generatedMessage.lead', 'lead')
            .where('emailThreads.mailboxAccount.id IN (:...mailboxIds)', {mailboxIds})
            .select(
                [
                    "emailThreads.threadId",
                    "emailThreads.createdAt",
                    "emailThreads.lastInteractedAt",
                    "generatedMessage.subject",
                    "lead.firstName",
                    "lead.lastName",
                    "lead.email",
                    "lead.photoURL"
                ]
            )
            .orderBy('emailThreads.lastInteractedAt', 'DESC')
            .getMany();

        return threads;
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
        return await this.emailEnrichmentService.enrichThreads(threads);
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

    async getNextMailbox(organizationId: number):Promise<MailboxAccount> {
        console.log('Finding next mailbox for organization: '+organizationId);
        const currentTime = new Date();
        const minutes = 5
        const compareDate = format(new Date(currentTime.getTime() - minutes * 60000),'yyyy-MM-dd HH:mm:ss.SSSSSS')
        
        console.log('Comparing date: ',compareDate)
        const availableMailboxIds = await this.checkNewAdded(organizationId);

        if (availableMailboxIds.length > 0) {
            return availableMailboxIds[0];
        }
        
        const mailboxRecentlyUsed = this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .leftJoin('mailboxAccount.organization', 'organization')
            .select("mailboxAccount.id", "mailboxId")
            .where('organization.id = :organizationId', {organizationId})
            .andWhere('emailThreads.createdAt > :date', {date: compareDate} )
            .groupBy('mailboxAccount.id')

        console.log(`Mailboxes used in the last ${minutes} minutes`,await mailboxRecentlyUsed.getRawMany())   

        const mailboxWithCapacity = this.threadRepository
            .createQueryBuilder('emailThreads')
            .select("mailboxAccount.id", "mailboxId")
            .addSelect('COUNT(emailThreads.id)', 'mailsSent')
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .leftJoin('mailboxAccount.organization', 'organization')
            .where('organization.id = :organizationId', {organizationId})
            .groupBy('mailboxAccount.id')
            .having('max("mailboxAccount".daily_capacity) > COUNT(emailThreads.id)')
        
        console.log("all mailboxes with capacity",await mailboxWithCapacity.getRawMany())

        const main = mailboxWithCapacity
            .andWhere(`mailboxAccount.id NOT IN (${mailboxRecentlyUsed.getQuery()})`)
            .andWhere('mailboxAccount.isActive = :isActive',{isActive:true})
            .setParameters(mailboxRecentlyUsed.getParameters());

        console.log(main.getSql(),main.getParameters())
        console.log("selected mailbox: ",await main.getRawMany())

        const mailboxes = await main.getRawMany();

        if (mailboxes.length === 0) {
            this.logger.error('No mailboxes found for organization: '+organizationId);
            return null;
        } else {
            const mailboxId = mailboxes[0].mailboxId;
            return await this.mailService.findMailboxById(mailboxId);
        }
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
}