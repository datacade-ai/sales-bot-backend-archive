import { BadRequestException, forwardRef, Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Followups } from "./entities/followup.entity";
import { RequestCreateFollowupDto } from "./dto/create-followup.dto";
import { Repository } from "typeorm";
import { ThreadManagerService } from "../mail/meassage-storage/threadManager.service";
import { FollowupStatus } from "./dto/followup-status .enum";
// import { SchedulingService } from "./scheduling.service";
import { EmailService } from "../mail/email.service";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { MailService } from "../mail/mail.service";
import { FollowupRepository } from "./repository/followup.repository";
import { ScheduleFollowUpDto } from "./dto/schedule-follow-up.dto";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";

@Injectable()
export class FollowupService {
    logger = new Logger(FollowupService.name);

    constructor(
        @InjectRepository(Followups)
        private followupRepository: Repository<Followups>,
        
        // @Inject(SchedulingService)
        // private schedulingService: SchedulingService,

        @Inject(ThreadManagerService)
        private threadManagerService: ThreadManagerService,

        @Inject(forwardRef(() => MailService))
        private mailService: MailService,

        @Inject(EmailService)
        private emailService: EmailService,
        
        private readonly followupRepositoryService: FollowupRepository,

        private readonly eventEmitter: EventEmitter2
    ) {}

    async getFollowupMessages(messageId:number){
        const followups = await this.followupRepositoryService.getFollowupMessages(messageId);

        return followups.map((followup)=>({
            body: followup.body,
            subject: followup.subject,
            followupNumber: followup.followupNumber
        }))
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
        await this.followupRepository.save(followup);
    }

    createFollowup(requestCreateFollowupDto:RequestCreateFollowupDto){
        const followup = new Followups();
        followup.body = requestCreateFollowupDto.body;
        followup.generatedMessageId = requestCreateFollowupDto.generatedMessageId;
        followup.subject = requestCreateFollowupDto.subject;
        followup.followupNumber = requestCreateFollowupDto.order;
        
        return this.followupRepository.create(followup);
    }

    async insertFollowups(followups:Followups[]){ 
        await this.followupRepository.insert(followups).catch((error)=>{
            throw new BadRequestException(error);
        });
    }

    async createFollowupsViaQueryRunner(queryRunner:CustomQueryRunner,followups:Followups[]){
        await queryRunner.createMany(Followups,followups);
    }

    @OnEvent(Events.SCHEDULE_FOLLOWUP)
    async scheduleFollowup( scheduleFollowUpDto:ScheduleFollowUpDto ){
        const { generatedMessageId, order } = scheduleFollowUpDto;
        const thread = await this.threadManagerService.getThreadByGeneratedMessageId(scheduleFollowUpDto.generatedMessageId);
        
        if( ! thread ){
            throw new Error('No thread found for the given generated message id');
        }

        const followup = await this.followupRepositoryService.getFollowupsForScheduling(generatedMessageId,order);

        if( ! followup ){
            this.logger.error(`No followup found for the given generated message id and order: ${generatedMessageId} ${order}`);
            return;
        }

        await this.followupRepository.update(followup.id,{
            status: FollowupStatus.SCHEDULED,
            followupDate: new Date(),
            mailboxId: thread.mailboxAccount.id
        });

        this.logger.debug(`Followup ${ FollowupStatus.SCHEDULED } ${followup.id}`);  
    }

    @OnEvent(Events.CANCEL_FOLLOWUP)
    async cancelFollowups(generatedMessageId:number){
        this.logger.debug(`Cancelling followups for generated message id: ${generatedMessageId}`);
        await this.followupRepository.update({generatedMessageId},{status:FollowupStatus.CANCELLED});
    }

    // filterFollowups(followup:Followups){
    //     const timezone = this.schedulingService.getTimezone(
    //         followup.generatedMessage.lead.country,
    //         followup.generatedMessage.lead.city
    //     ); 
    //     const from = followup.generatedMessage.campaign.allowSendingFrom
    //     const to = followup.generatedMessage.campaign.allowSendingTo
    //     return this.schedulingService.canSendMessage(
    //         from,
    //         to,
    //         timezone,
    //         followup.generatedMessage.campaign.dayOfWeek
    //     )
    // }

    async deleteFollowups(queryRunner:CustomQueryRunner,generatedMessageId:number){
        await queryRunner.update(Followups,{ generatedMessageId },
            {
                isDeleted:true,
                isCurrent:false
            });
    }
}