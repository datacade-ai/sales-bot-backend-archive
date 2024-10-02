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
        const currentTime = new Date();
        const minutes = 5
        const compareDate = format(new Date(currentTime.getTime() - minutes * 60000),'yyyy-MM-dd HH:mm:ss.SSSSSS')
        
        const availableMailboxIds = await this.checkNewAdded(organizationId);

        if (availableMailboxIds.length > 0) {
            this.logger.log('Newly added mailbox found with id: '+availableMailboxIds[0])
            return availableMailboxIds[0];
        }

        this.logger.log('No newly added mailbox found, checking for available mailboxes...')
        
        const mailboxRecentlyUsed = this.threadRepository
            .createQueryBuilder('emailThreads')
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .leftJoin('mailboxAccount.organization', 'organization')
            .select("mailboxAccount.id", "mailboxId")
            .where('organization.id = :organizationId', {organizationId})
            .andWhere('emailThreads.createdAt > :date', {date: compareDate} )
            .groupBy('mailboxAccount.id')

        const mailboxRecentlyUsedRaw = await mailboxRecentlyUsed.getRawMany();
        this.logger.log('Mailboxes used in the last '+minutes+' minutes that will be excluded: '+mailboxRecentlyUsedRaw.length)

        const mailboxesWithCapacity = this.threadRepository
            .createQueryBuilder('emailThreads')
            .select('mailboxAccount.id', 'mailboxId')
            .addSelect('MAX(mailboxAccount.dailyCapacity)', 'dailyCapacity')
            .addSelect('COUNT(emailThreads.id)', 'threads')
            .leftJoin('emailThreads.mailboxAccount', 'mailboxAccount')
            .where('mailboxAccount.organizationId = :organizationId', { organizationId })
            .andWhere('DATE(emailThreads.createdAt) = CURRENT_DATE')
            .groupBy('mailboxAccount.id')
            .having('COUNT(emailThreads.id) < MAX(mailboxAccount.dailyCapacity)')
            .orderBy('threads', 'ASC');

        console.log("")
        console.log(mailboxesWithCapacity.getSql())
        console.log("")
        console.log(mailboxesWithCapacity.getQuery())
        console.log("")
        
        const mailboxWithCapacityRaw = await mailboxesWithCapacity.getRawMany();
        this.logger.log("There are "+mailboxWithCapacityRaw.length+" mailboxes with capacity")

        if (mailboxWithCapacityRaw.length === 0) {
            this.logger.error('No mailboxes with capacity found for organization add more mailboxes or increase the daily capacity for the mailboxes '+organizationId);
            return null;
        } else if (mailboxRecentlyUsedRaw.length === mailboxWithCapacityRaw.length) {
            this.logger.error(mailboxWithCapacityRaw.length +' mailboxes with capacity are all used in the past '+minutes+' minutes, the next mail can be sent after the next ~'+minutes+' minutes');
            return null;
        }

        let main = mailboxesWithCapacity
            .andWhere('mailboxAccount.isActive = :isActive',{isActive:true});

        if(mailboxRecentlyUsedRaw.length > 0) {
            main = main.andWhere(`mailboxAccount.id NOT IN (${mailboxRecentlyUsed.getQuery()})`)
            main.setParameters(mailboxRecentlyUsed.getParameters())
        }

        const mailboxes = await main.getRawMany();

        this.logger.log("selected mailbox: ",mailboxes.length)

        if (mailboxes.length === 0) {
            this.logger.error('No active mailboxes found for organization activate atleast 1 mailbox to send the mail: '+organizationId);
            return null;
        } else {
            const randomIndex = Math.floor(Math.random() * mailboxes.length);
            const mailboxId = mailboxes[randomIndex].mailboxId;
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