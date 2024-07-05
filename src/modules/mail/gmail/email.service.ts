import { Injectable,Inject } from "@nestjs/common";
import { GmailService } from "./gmail.service"; 
import { MailService } from "../mail.service";
import { EmailDto } from "../dto/email.dto";

@Injectable()
export class EmailService {
    constructor(
        @Inject(GmailService)
        private readonly gmailService: GmailService,

        @Inject(MailService)
        private readonly mailService: MailService
    ) {}

    async sendEmail(mailboxEmail:string ,emailDto:EmailDto) {
        const mailbox = await this.mailService.findMailboxByEmail(mailboxEmail);
        await this.gmailService.setCredentials(mailbox.email);
        return await this.gmailService.sendEmail(emailDto.to, emailDto.subject, emailDto.message);
    }

    async createDraft(mailbox,email: string, subject: string, message: string) {
        await this.gmailService.setCredentials(mailbox.email);
        return await this.gmailService.createDraft(email, subject, message);
    }

    async readEmails(mailboxEmail:string) {
        const mailbox = await this.mailService.findMailboxByEmail(mailboxEmail);
        await this.gmailService.setCredentials(mailbox.email);
        return await this.gmailService.readEmails();
    }
}