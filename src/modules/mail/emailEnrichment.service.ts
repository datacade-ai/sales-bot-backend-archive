import { forwardRef, Injectable } from "@nestjs/common";
import { GmailService } from "./gmail/gmail.service";
import { GraphProvider } from "./outlook/graph.provider";
import { Hosts } from "./entities/mailHosts.enum";
import { EmailThreads } from "./meassage-storage/entities/emailThread.entity";
import { IEmailServerAPI } from "./interfaces/EmailServerAPI.interface";
import { Logger } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import { EmailStorage } from "./meassage-storage/emailStorage.service";
import { MailService } from "./mail.service";

Injectable()
export class EnrichmentService {
    private logger = new Logger(EnrichmentService.name)
    private mailService 

    constructor(
        @Inject(GmailService)
        private gmailService: GmailService,
        
        @Inject(GraphProvider)
        private outlookService: GraphProvider,

        @Inject(EmailStorage)
        private emailStorage: EmailStorage,

        @Inject(forwardRef(() => MailService))
        private mailAccountService: MailService
    ){}

    async enrichThread(thread:EmailThreads){
        await this.selectServiceType(thread.threadId)
        this.logger.debug('Mail Service set to: ', this.mailService.name)
        await this.mailService.setCredentials(thread.mailboxAccount.id.toString())
        const threadEnriched = await this.mailService.getThreads(thread.threadId)
        return threadEnriched
    }

    async enrichThreads(threads:EmailThreads[]){
        let enrichedThreads = []
        threads.forEach(async thread => {
            const enrichedThread = this.enrichThread(thread)
            enrichedThreads.push(enrichedThread)
        })
        return enrichedThreads;
    }

    setServiceType(serviceType: Hosts): void {
        if (serviceType === Hosts.GMAIL) {
            this.mailService = this.gmailService;
        } else if (serviceType === Hosts.OUTLOOK) {
            this.mailService = this.outlookService;
        }
        this.logger.debug('Mail Service successfully set to:', this.mailService);
    }

    async selectServiceType(threadId: string): Promise<void> {
        const thread = await this.emailStorage.getThread(threadId);
        const mailbox = await this.mailAccountService.findMailboxById(thread.mailboxAccount.id)

        if (mailbox.host == Hosts.GMAIL) {
            this.logger.debug('Depending on thread length, Service Type: Gmail');
            this.setServiceType(Hosts.GMAIL);
        } else if (mailbox.host == Hosts.OUTLOOK) {
            this.logger.debug('Depending on thread length, Service Type: Outlook');
            this.setServiceType(Hosts.OUTLOOK);
        }
    }

}