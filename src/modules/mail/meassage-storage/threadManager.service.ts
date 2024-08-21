import { forwardRef, Inject, Injectable } from "@nestjs/common";
import { EmailThreadDto } from "./dto/emailThread.dto";
import { EmailSentRecDto } from "./dto/emailSentRec.dto";
import { UsersService } from "../../home/redacted";
import { MailService } from "../mail.service";
import { EmailThreads } from "./entities/emailThread.entity";
import { Repository } from "typeorm";
import { In } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { EmailThreadCommunication } from "./entities/emailSentRec.entity";
import { EnrichmentService } from "../emailEnrichment.service";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { MailboxAccount } from "../entities/mailboxAccount.entity";

@Injectable()
export class ThreadManagerService {
    constructor(
        private userService:UsersService,
        private mailService: MailService,
        private emailEnrichmentService: EnrichmentService,

        @InjectRepository(EmailThreads)
        private threadRepository: Repository<EmailThreads>,
    ) {}

    async getThreadForUser(user:PayloadDto) {
        const organization = user.organizationIds[0];
        const mailboxes = await this.mailService.getMailboxes(organization.id)
        const mailboxIds = mailboxes.map(mailbox => mailbox.id);
        const threads = await this.threadRepository.find({where:{mailboxAccount:{id:In(mailboxIds)}}});
        return threads;
    }

    async getEmailsForThread(threadId: string) {
        const thread = await this.threadRepository.findOne({
            where:{
                threadId
            },
            relations:['mailboxAccount']
        });
        return await this.emailEnrichmentService.enrichThread(thread);
    }

    async getEmailsForThreads(threadIds: string[]) {
        const threads = await this.threadRepository.find({where:{threadId:In(threadIds)}});
        return await this.emailEnrichmentService.enrichThreads(threads);
    }

    async getNextMailbox(organizationId: number) {
        const allMailboxes = await this.mailService.getMailboxes(organizationId);
        
        if (allMailboxes.length === 1) {
            return allMailboxes[0];
        } else if (allMailboxes.length > 1) {
            const mailboxes = await this.threadRepository.find({
                where: {
                    mailboxAccount: {
                        organization: { id: organizationId }
                    }
                },
                relations: ['mailboxAccount'],
                order: {
                    createdAt:"DESC" // Assuming you have a `lastUsedAt` timestamp
                }
            });
            const lastUsedMailbox = mailboxes[0]; // The most recently used mailbox
        
            const lastIndex = allMailboxes.findIndex(mailbox => mailbox.id === lastUsedMailbox.mailboxAccount.id);
            const nextIndex = (lastIndex + 1) % allMailboxes.length;
            const nextMailbox = allMailboxes[nextIndex];
            
            return nextMailbox;
        }
    }
}