import { forwardRef, Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Followups } from "./entities/followup.entity";
import { RequestCreateFollowupDto } from "./dto/create-followup.dto";
import { LessThanOrEqual, MoreThanOrEqual, Repository } from "typeorm";
import { GeneratedMessageService } from "./generatedMessage.service";
import { ThreadManagerService } from "../mail/meassage-storage/threadManager.service";
import { Cron, CronExpression } from "@nestjs/schedule";
import { FollowupStatus } from "./dto/followup-status .enum";
import { SchedulingService } from "./scheduling.service";
import { EmailDto } from "../mail/dto/email.dto";
import { EmailService } from "../mail/email.service";
import { GenerateMessage } from "./entities/generateMessage.entity";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { MailService } from "../mail/mail.service";

@Injectable()
export class FollowupService {
    logger = new Logger(FollowupService.name);

    constructor(
        @InjectRepository(Followups)
        private followupRepository: Repository<Followups>,
        
        @Inject(GeneratedMessageService)
        private generatedMessageService: GeneratedMessageService,

        @Inject(SchedulingService)
        private schedulingService: SchedulingService,

        @Inject(ThreadManagerService)
        private threadManagerService: ThreadManagerService,

        @Inject(forwardRef(() => MailService))
        private mailService: MailService,

        @Inject(EmailService)
        private emailService: EmailService
    ) {}

    async getFollowupMessages(organizationId:number){
        const followups = await this.followupRepository.createQueryBuilder("followup")
            .leftJoin("followup.generatedMessage","generatedMessage")
            .leftJoin("generatedMessage.lead","lead")
            .leftJoin("generatedMessage.campaign","campaign")
            .leftJoin("campaign.userOrganization","userOrganization")
            .where("userOrganization.organizationId = :organizationId",{organizationId})
            .andWhere("followup.status = :status",{status:FollowupStatus.SCHEDULED})
            .select([
                "followup.id",
                "followup.followupDate",
                "followup.status",
                "generatedMessage.id",
                "generatedMessage.subject",
                "generatedMessage.body",
                "lead.id",
                "lead.email"
            ])
    }

    async getFollowupsForGeneratedMessage(generatedMessageId:number){
        return this.followupRepository.find({where:{
            generatedMessageId,
            isDeleted: false
        }});
    }

    async sentFollowup(followupId:number){
        const followup = await this.followupRepository.findOne({where:{id:followupId}});
        followup.status = FollowupStatus.SENT;
        this.followupRepository.save(followup);
    }

    async saveFollowUp(requestCreateFollowupDto:RequestCreateFollowupDto){ 
        
        const generatedMessage = await requestCreateFollowupDto.queryRunner.read<GenerateMessage>(GenerateMessage,{where:{id:requestCreateFollowupDto.generatedMessageId}});
        
        if(!generatedMessage){
            throw new Error('Generated message not found');
        }

        const followup = new Followups();
        followup.body = requestCreateFollowupDto.body;
        followup.generatedMessageId = requestCreateFollowupDto.generatedMessageId;
        followup.subject = generatedMessage.subject;
        followup.followupNumber = requestCreateFollowupDto.order;
        
        const savedFollowup = await requestCreateFollowupDto.queryRunner.create<Followups>(Followups,followup);

        return savedFollowup;
    }

    @OnEvent(Events.SCHEDULE_FOLLOWUP)
    async scheduleFollowup(generatedMessageId:number){
        const followups = await this.followupRepository.find(
            {
                where:{
                    generatedMessageId
                },
                relations: [
                    "generatedMessage",
                    "generatedMessage.campaign",
                    "generatedMessage.campaign.campaignSettings"
                ]
            },            
        );
        const threads = await this.threadManagerService.getThreadByGeneratedMessageId(generatedMessageId);
        
        if(threads.length === 0){
            throw new Error('No thread found for the given generated message id');
        }
        
        const thread = threads[threads.length - 1];

        for (const followup of followups) {
            let dateOffset:number;
            const chosenFollowup = followup.generatedMessage.campaign.campaignSettings.followups.filter(f => f.order === followup.followupNumber)
            dateOffset = chosenFollowup[0].daysAfter;
            
            followup.status = FollowupStatus.SCHEDULED;
            followup.followupDate = new Date(thread.createdAt.getTime() + dateOffset * 24 * 60 * 60 * 1000);
            followup.mailboxId = thread.mailboxAccount.id;
            const updatedFollowup = await this.followupRepository.save(followup);
            this.logger.debug(`Followup ${updatedFollowup.status} ${updatedFollowup.id}`);
        }
    }

    @OnEvent(Events.CANCEL_FOLLOWUP)
    async cancelFollowups(generatedMessageId:number){
        this.logger.debug(`Cancelling followups for generated message id: ${generatedMessageId}`);
        await this.followupRepository.update({generatedMessageId},{status:FollowupStatus.CANCELLED});
    }

    filterFollowups(followup:Followups){
        const timezone = this.schedulingService.getTimezone(
            followup.generatedMessage.lead.country,
            followup.generatedMessage.lead.city
        ); 
        const from = this.schedulingService.timeStringFromDate(followup.generatedMessage.campaign.campaignSettings.allowSendingFrom);
        const to = this.schedulingService.timeStringFromDate(followup.generatedMessage.campaign.campaignSettings.allowSendingTo);
        return this.schedulingService.canSendMessage(
            from,
            to,
            timezone
        )
    }

    @Cron(CronExpression.EVERY_5_MINUTES)
    async sendFollowUp(followupId:number){
        this.logger.debug('sending followup');
        const activeFollowups = await this.followupRepository.find(
            {
                where:{
                    status: FollowupStatus.SCHEDULED,
                    followupDate: LessThanOrEqual(new Date()),
                    isCurrent: true
                },
                relations: [
                    "generatedMessage",
                    "generatedMessage.campaign",
                    "generatedMessage.campaign.campaignSettings",
                    "generatedMessage.campaign.userOrganization.organization",
                    "generatedMessage.thread",
                    "generatedMessage.lead",
                ]
            }
        );
        this.logger.debug(`active followups: ${activeFollowups.length}`);
        const filteredFollowups = activeFollowups.filter(this.filterFollowups.bind(this));
        this.logger.debug(`filtered followups: ${filteredFollowups.length}`);
        for (const followup of filteredFollowups) {
            const organization = followup.generatedMessage.campaign.userOrganization.organization.id;
            const mailbox = await this.mailService.getMailboxAndValidate(followup.mailboxId);
            
            if(!mailbox){
                this.logger.error('No available mailboxes found for organization. skipping message. retrying again soon');
                continue;
            }

            const emailDto:EmailDto = {
                to: followup.generatedMessage.lead.email,
                subject: followup.subject,
                message: followup.body,
                threadId: followup.generatedMessage.thread.threadId,
                generatedMessage: followup.generatedMessage
            }
            emailDto.to = "redacted@example.invalid"
            this.emailService.sendEmail(mailbox.id,emailDto);
            this.sentFollowup(followup.id);
        }
    }
}