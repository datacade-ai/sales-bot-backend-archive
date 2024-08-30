import { Inject, Injectable, Logger } from "@nestjs/common";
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

@Injectable()
export class FollowupService {
    logger = new Logger(FollowupService.name);

    constructor(
        @InjectRepository(Followups)
        private followupRepository: Repository<Followups>,
        
        @Inject(ThreadManagerService)
        private generatedMessageService: ThreadManagerService,

        @Inject(SchedulingService)
        private schedulingService: SchedulingService,

        @Inject(ThreadManagerService)
        private threadManagerService: ThreadManagerService,

        @Inject(EmailService)
        private emailService: EmailService
    ) {}

    async sentFollowup(followupId:number){
        const followup = await this.followupRepository.findOne({where:{id:followupId}});
        followup.status = FollowupStatus.SENT;
        this.followupRepository.save(followup);
    }

    async saveFollowUp(requestCreateFollowupDto:RequestCreateFollowupDto){ 
        const threads = await this.generatedMessageService.getThreadByGeneratedMessageId(requestCreateFollowupDto.generatedMessageId);
        const existingFollowup = await this.followupRepository.find({
            where:{
                generatedMessageId:requestCreateFollowupDto.generatedMessageId
            },
            order:{
                followupNumber: 'DESC'
            },
            take:1
        });
        if(threads.length === 0){
            throw new Error('No thread found for the given generated message id');
        }

        const thread = threads[threads.length - 1];
        let dateOffset:number;
        if (!existingFollowup[0].followupNumber) {
            dateOffset = thread.generatedMessage.campaign.campaignSettings.followups.filter(followup => followup.order === 1)[0].daysAfter;
        } else {
            dateOffset = thread.generatedMessage.campaign.campaignSettings.followups.filter(followup => followup.order === existingFollowup[0].followupNumber + 1)[0].daysAfter;
        }
        
        const followup = new Followups();
        followup.body = requestCreateFollowupDto.body;
        followup.subject = thread.generatedMessage.subject;
        followup.generatedMessageId = requestCreateFollowupDto.generatedMessageId;
        followup.followupDate = new Date(thread.createdAt.setDate(thread.createdAt.getDate() + dateOffset));
        followup.followupNumber = thread.generatedMessage.followups.length + 1;
        
        return this.followupRepository.save(followup);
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

    @Cron(CronExpression.EVERY_30_SECONDS)
    async sendFollowUp(followupId:number){
        console.log('sending followup');
        const activeFollowups = await this.followupRepository.find(
            {
                where:{
                    status: FollowupStatus.SCHEDULED,
                    followupDate: LessThanOrEqual(new Date())
                },
                relations: [
                    "generatedMessage",
                    "generatedMessage.campaign.campaignSettings",
                    "generatedMessage.campaign.userOrganization.organization",
                    "generatedMessage.thread",
                    "generatedMessage.lead",
                ]
            }
        );
        console.log(`active followups: ${activeFollowups.length}`);
        const filteredFollowups = activeFollowups.filter(this.filterFollowups.bind(this));
        console.log(`filtered followups: ${filteredFollowups.length}`);
        for (const followup of filteredFollowups) {
            const organization = followup.generatedMessage.campaign.userOrganization.organization.id;
            const mailbox = await this.threadManagerService.getNextMailbox(organization)
            
            if(!mailbox){
                this.logger.error('No available mailboxes found for organization. skipping message. retrying again soon');
                continue;
            }

            const emailDto:EmailDto = {
                to: "redacted@example.invalid",
                subject: followup.subject,
                message: followup.body,
                threadId: followup.generatedMessage.thread.threadId
            }

            this.emailService.sendEmail(mailbox.id,emailDto);
            this.sentFollowup(followup.id);
        }
    }
}