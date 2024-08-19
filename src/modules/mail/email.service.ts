import { Injectable,Inject } from "@nestjs/common";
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
@Injectable()
export class EmailService {
    constructor(
        @Inject(GmailService)
        private readonly gmailService: GmailService,

        @Inject(MailService)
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
        var returnData:EmailSentResponse;
        if (mailboxAccount.host === Hosts.GMAIL) {
            await this.gmailService.setCredentials(mailboxAccount.id as unknown as string);
            const response =  await this.gmailService.sendEmail(emailDto.to, emailDto.subject, emailDto.message);
            returnData = {
                threadId:response.data.threadId,
                mailboxAccount: await this.mailService.findMailboxById(mailboxAccountId)
            }
        } 
        const emailThreadDto:EmailThreadDto = {
            threadId: returnData.threadId,
            mailboxAccount: mailboxAccount,
            sentTo: emailDto.to
        }

        this.generatedMessageService.approveMessage(emailDto.generatedMessageId);
        this.eventEmitter.emit(Events.EMAIL_SENT, emailThreadDto);
        return returnData;
    }
}