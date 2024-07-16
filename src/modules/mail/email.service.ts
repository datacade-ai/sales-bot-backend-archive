import { Injectable,Inject } from "@nestjs/common";
import { GmailService } from "./gmail/gmail.service"; 
import { MailService } from "./mail.service";
import { EmailDto } from "./dto/email.dto";
import { Hosts } from "./entities/mailHosts.enum";
import { GraphProvider } from "./outlook/graph.provider";
@Injectable()
export class EmailService {
    constructor(
        @Inject(GmailService)
        private readonly gmailService: GmailService,

        @Inject(MailService)
        private readonly mailService: MailService,

        @Inject(GraphProvider)
        private readonly graphProvider: GraphProvider
    ) {}

    async sendEmail(mailboxAccountId:number ,emailDto:EmailDto) {
        console.log('mailboxId',mailboxAccountId);
        const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId);
        if (mailboxAccount.host === Hosts.GMAIL) {
            await this.gmailService.setCredentials(mailboxAccount.email);
            return await this.gmailService.sendEmail(emailDto.to, emailDto.subject, emailDto.message);
        } else if (mailboxAccount.host === Hosts.OUTLOOK) {
            return this.graphProvider.sendEmail(mailboxAccount.id,emailDto);
        }
    }

    async createDraft(mailbox,email: string, subject: string, message: string) {
        await this.gmailService.setCredentials(mailbox.email);
        return await this.gmailService.createDraft(email, subject, message);
    }

    async readEmails(mailboxAccountId:number) {
        const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId);
        if (mailboxAccount.host === Hosts.GMAIL) {
        
            await this.gmailService.setCredentials(mailboxAccount.id as unknown as string);
            return await this.gmailService.readEmails();
        
        } else if (mailboxAccount.host === Hosts.OUTLOOK) {

            return this.graphProvider.readEmails(mailboxAccount.id);
        
        }
    }
}