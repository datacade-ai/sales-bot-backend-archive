import { Injectable,Inject, Logger, forwardRef } from "@nestjs/common";
import { GmailService } from "./gmail/gmail.service"; 
import { MailService } from "./mail.service";
import { EmailDto } from "./dto/email.dto";
import { Hosts } from "./entities/mailHosts.enum";
import { GraphProvider } from "./outlook/graph.provider";
import { response } from "express";
import { EmailSentResponse } from "./outlook/dto/email-sent-response.dto";
import { EmailThreadDto } from "./meassage-storage/dto/emailThread.dto";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";
import { IEmailServerAPI } from "./interfaces/EmailServerAPI.interface";
@Injectable()
export class EmailService {

    private readonly logger = new Logger(EmailService.name);

    constructor(
        @Inject(GmailService)
        private readonly gmailService: GmailService,

        @Inject(forwardRef(() => MailService))
        private readonly mailService: MailService,

        @Inject(GraphProvider)
        private readonly graphProvider: GraphProvider,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,

        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService
    ) {}

    async sendEmail(mailboxAccountId:number ,emailDto:EmailDto):Promise<EmailSentResponse> {
        const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId);
        const mailbox = this.getProvider(mailboxAccount.host);

        this.logger.log("signature added to mail",mailboxAccount.signature);
        emailDto.message = emailDto.message + "<br>" + mailboxAccount.signature

        var returnData:EmailSentResponse;
        await mailbox.setCredentials(mailboxAccountId.toString());
        
        const response = await mailbox.sendEmail(emailDto.to, emailDto.subject, emailDto.message,emailDto.threadId);
        returnData = {
            threadId: response.threadId,
            mailboxAccount: response.mailboxAccount
        }

        this.logger.log("email sent successfully with thread id", returnData.threadId);

        const emailThreadDto:EmailThreadDto = {
            threadId: returnData.threadId,
            mailboxAccount: mailboxAccount,
            sentTo: emailDto.to,
            generatedMessage: emailDto.generatedMessage
        }

        this.logger.log("Creating a thread and scheduling the followups");
        if (!emailDto.threadId){
            this.eventEmitter.emit(Events.EMAIL_SENT, emailThreadDto);
        }
        
        await this.generatedMessageService.approveMessage(emailDto.generatedMessage.id);
        return returnData;
    }

    getProvider(host:Hosts):IEmailServerAPI {
        if (host === Hosts.GMAIL) {
            return this.gmailService;
        } else if (host === Hosts.OUTLOOK) {
            return this.graphProvider;
        }
    }
}