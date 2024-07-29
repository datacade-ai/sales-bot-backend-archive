import { Injectable } from "@nestjs/common";
import { GmailService } from "./gmail/gmail.service";
import { GraphProvider } from "./outlook/graph.provider";
import { Hosts } from "./entities/mailHosts.enum";
import { EmailThreads } from "./entities/emailThread.entity";
import { EmailServerAPI } from "./interfaces/EmailServerAPI.interface";
import { Logger } from "@nestjs/common";
import { Inject } from "@nestjs/common";

Injectable()
export class EnrichmentService {
    private logger = new Logger(EnrichmentService.name)
    private mailService 

    constructor(
        @Inject(GmailService)
        private gmailService: GmailService,
        
        @Inject(GraphProvider)
        private outlookService: GraphProvider
    ){}

    async enrichThread(thread:EmailThreads){
        this.selectServiceType(thread.threadId)
        this.logger.debug('Mail Service set to: ', this.mailService)
        await this.mailService.setCredentials(thread.mailboxAccountId.toString())
        console.log(this.mailService.accessToken)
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

    selectServiceType(threadId: string): void {
        if (threadId.length <= 16) {
            this.logger.debug('Depending on thread length, Service Type: Gmail');
            this.setServiceType(Hosts.GMAIL);
        } else if (threadId.length > 16) {
            this.logger.debug('Depending on thread length, Service Type: Outlook');
            this.setServiceType(Hosts.OUTLOOK);
        }
    }

}