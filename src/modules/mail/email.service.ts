import { Injectable,Inject } from "@nestjs/common";
import { GmailService } from "./gmail/gmail.service"; 
import { MailService } from "./mail.service";
import { EmailDto } from "./dto/email.dto";
import { Hosts } from "./entities/mailHosts.enum";
import { GraphProvider } from "./outlook/graph.provider";
@Injectable()
export class EmailService {
    // TODO: based on mailbox type redirect to optlook or google in all functions
    constructor(
        @Inject(GmailService)
        private readonly gmailService: GmailService,

        @Inject(MailService)
        private readonly mailService: MailService,

        @Inject(GraphProvider)
        private readonly graphProvider: GraphProvider
    ) {}

    async sendEmail(mailboxId:number ,emailDto:EmailDto) {
        console.log('mailboxId',mailboxId);
        const mailbox = await this.mailService.findMailboxById(+mailboxId);
        if (mailbox.host === Hosts.GMAIL) {
            await this.gmailService.setCredentials(mailbox.email);
            return await this.gmailService.sendEmail(emailDto.to, emailDto.subject, emailDto.message);
        } else if (mailbox.host === Hosts.OUTLOOK) {
            return this.graphProvider.sendEmail(mailbox.id,emailDto);
        }
    }

    async createDraft(mailbox,email: string, subject: string, message: string) {
        await this.gmailService.setCredentials(mailbox.email);
        return await this.gmailService.createDraft(email, subject, message);
    }

    async readEmails(mailboxId:number) {
        const mailbox = await this.mailService.findMailboxById(+mailboxId);
        if (mailbox.host === Hosts.GMAIL) {
        
            await this.gmailService.setCredentials(mailbox.id as unknown as string);
            return await this.gmailService.readEmails();
        
        } else if (mailbox.host === Hosts.OUTLOOK) {

            return this.graphProvider.readEmails(mailbox.id);
        
        }
    }
}