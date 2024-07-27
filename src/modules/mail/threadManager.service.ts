import { Injectable } from "@nestjs/common";
import { EmailThreadDto } from "./dto/emailThread.dto";
import { EmailSentRecDto } from "./dto/emailSentRec.dto";
import { UsersService } from "../home/redacted";
import { MailService } from "./mail.service";
import { EmailThreads } from "./entities/emailThread.entity";
import { Repository } from "typeorm";
import { In } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { EmailSentRec } from "./entities/emailSentRec.entity";
import { EnrichmentService } from "./emailEnrichment.service";

@Injectable()
export class ThreadManagerService {
    constructor(
        private userService:UsersService,
        private mailService: MailService,
        private emailEnrichmentService: EnrichmentService,

        @InjectRepository(EmailThreads)
        private threadRepository: Repository<EmailThreads>
    ) {}

    async getThreadForUser(userId: number) {
        const user = await this.userService.findOne(userId,0);
        const mailboxes = await this.mailService.getMailboxes(user.id)
        const mailboxIds = mailboxes.map(mailbox => mailbox.id);
        const threads = await this.threadRepository.find({where:{mailboxAccountId:In(mailboxIds)}});
        return threads;
    }

    async getEmailsForThread(threadId: string) {
        const thread = await this.threadRepository.findOne({where:{threadId}});
        return await this.emailEnrichmentService.enrichThread(thread);
    }

    async getEmailsForThreads(threadIds: string[]) {
        const threads = await this.threadRepository.find({where:{threadId:In(threadIds)}});
        return await this.emailEnrichmentService.enrichThreads(threads);
    }

    async createThread(threadDto: EmailThreadDto) {}
    async createEmailForThread(emailDto: EmailSentRecDto) {}
}