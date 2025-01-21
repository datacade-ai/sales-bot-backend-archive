import { Injectable,Inject, Logger, forwardRef } from "@nestjs/common";
import { MailService } from "./mail.service";
import { EmailDto } from "./dto/email.dto";
import { Hosts } from "./entities/mailHosts.enum";
import { GraphProvider } from "./outlook/graph.provider";
import { EmailSentResponse } from "./outlook/dto/email-sent-response.dto";
import { EmailThreadDto } from "./meassage-storage/dto/emailThread.dto";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
// import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";
import { IEmailServerAPI } from "./interfaces/EmailServerAPI.interface";
import { MailboxAccount } from "./entities/mailboxAccount.entity";
import { MailServiceFactory } from "./mail-service-factory";
import { TestEmailDto } from "./dto/testEmail.dto";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ConfigService } from "@nestjs/config";
@Injectable()
export class EmailService {

    private readonly logger = new Logger(EmailService.name);
    private readonly environment:string;

    constructor(
        @Inject(forwardRef(() => MailService))
        private readonly mailService: MailService,

        @Inject(GraphProvider)
        private readonly graphProvider: GraphProvider,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,

        // @Inject(forwardRef(() => GeneratedMessageService))
        // private readonly generatedMessageService: GeneratedMessageService,

        private readonly mailServiceFactory: MailServiceFactory,

        @Inject(ConfigService)
        private readonly configService: ConfigService
    ) {
        this.environment = configService.get('SENTRY_ENVIRONMENT','local');
    }

    async sendEmail(mailboxAccountId:number ,emailDto:EmailDto):Promise<EmailSentResponse> {
        const mailboxAccount = await this.mailService.findMailboxById(+mailboxAccountId);
        const mailbox = this.getProvider(mailboxAccount);

        this.logger.log("signature added to mail",mailboxAccount.signature);
        emailDto.message = emailDto.message + "<br>" + mailboxAccount.signature

        var returnData:EmailSentResponse;
        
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
        
        // await this.generatedMessageService.approveMessage(emailDto.generatedMessage.id);
        return returnData;
    }

    getProvider(mailboxAccount:MailboxAccount):IEmailServerAPI {
        if (mailboxAccount.host === Hosts.GMAIL) {
            return this.mailServiceFactory.getMailServiceProvider(mailboxAccount);
        } else if (mailboxAccount.host === Hosts.OUTLOOK) {
            return this.graphProvider;
        }
    }

    @OnEvent(Events.SEND_TEST_EMAIL)
    async sendTestEmail(testEmailDto:TestEmailDto):Promise<EmailSentResponse>{
        const mailboxAccount = await this.mailService.findMailboxById(+testEmailDto.mailboxAccountId);
        const mailbox = this.getProvider(mailboxAccount);
        return mailbox.sendEmail(testEmailDto.to, "test email by agent smith", testEmailDto.message,null);
    }

    @OnEvent(Events.UPDATE_MAILBOX_LAST_PLACEMENT_TEST_DATE)
    async updateLastPlacementTestDate(mailboxAccountId:number){
        await this.mailService.updateLastPlacementTestDate(mailboxAccountId);
    }

    @Cron(CronExpression.EVERY_30_MINUTES)
    async performPlacementTest(){

        if (['local','development'].includes( this.environment )) {
            this.logger.log("Skipping placement test in development environment");
            return;
        }

        const mailboxAccounts = await this.mailService.getMailboxesForPlacementTest();
        this.logger.log(`Found ${mailboxAccounts.length} mailboxes for placement test`);
        mailboxAccounts.forEach((mailboxAccount)=>{
            this.eventEmitter.emit(Events.START_PLACEMENT_TEST, {
                mailboxAccountId:mailboxAccount.id
            })
            this.eventEmitter.emit(Events.START_BLACKLIST_TEST,{mailboxAccountId:mailboxAccount.id,email:mailboxAccount.email});
        })
    }
}