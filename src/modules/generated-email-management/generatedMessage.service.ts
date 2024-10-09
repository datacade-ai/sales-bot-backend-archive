import { Injectable,Inject, forwardRef, NotFoundException, Logger, BadRequestException } from "@nestjs/common";
import { GenerateMessage } from "./entities/generateMessage.entity";
import { In, Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { Organizations } from "../organization/entities/organization.entity";
import { LeadManagementService } from "../lead-management/leadManagement.service";
import { EmailStatus } from "./dto/statuses.enum";
import { CampaignsService } from "../campaign-v2/campaigns.service";
import { GetScheduledMessagesDto } from "./dto/get-scheduled-messages.dto";
import { RequestUpdateMessageDto } from "./dto/request-update-message.dto";
import { FollowupService } from "./followup.service";
import { Followups } from "./entities/followup.entity";
import { UserOrganizations } from "../roles/entities/userOrganization.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { FollowupStatus } from "./dto/followup-status .enum";
import { GenerateMessageDto } from "./dto/create-generated-message.dto";

@Injectable()
export class GeneratedMessageService {
    
    logger = new Logger(GeneratedMessageService.name)
    
    constructor(
        @InjectRepository(GenerateMessage)
        private readonly generatedMessageRepository: Repository<GenerateMessage>,

        @Inject(forwardRef(()=>LeadManagementService))
        private readonly leadManagementService: LeadManagementService,

        @Inject(CampaignsService)
        private readonly campaignsService: CampaignsService,

        @InjectRepository(Followups)
        private readonly followupRepository: Repository<Followups>
    ) {}

    async getPendingGeneratedMessages(user:PayloadDto,page:number,recordsOnPage:number){
        const userOrganization:UserOrganizations = user.userOrganizationId[0]
        const campaigns = await this.campaignsService.getCampaignsForOrganization(userOrganization.id);

        if (!campaigns || campaigns.length === 0) {
            throw new NotFoundException("No campaigns found for the organization");
        } else if (!userOrganization) {
            throw new NotFoundException("No campaigns found for the organization");
        }

        recordsOnPage = recordsOnPage || 10;
        page = page || 1;
        let campaignIds = campaigns.map(camp => camp.id);

        const query = this.generatedMessageRepository
            .createQueryBuilder("generateMessage")
            .leftJoin("generateMessage.campaign","campaign")
            .leftJoin("generateMessage.lead","lead")
            .leftJoin("lead.recipientCompany","recipientCompany")
            .where("campaign.id IN (:...campaignIds)",{campaignIds})
            .andWhere("generateMessage.status = :status",{status:EmailStatus.PENDING})
            .andWhere("generateMessage.isCurrent = :current",{current:true})
            .andWhere("generateMessage.isDeleted = :deleted",{deleted:false})
            .andWhere("lead.isDeleted = :deleted",{deleted:false})
            .andWhere("generateMessage.isDiscarded = :discarded",{discarded:false})
            .select([
                "generateMessage.subject",
                "generateMessage.body",
                "generateMessage.parentMessageId",
                "lead.firstName",
                "lead.lastName",
                "lead.email",
                "lead.title",
                "lead.photoURL",
                "lead.headline",
                "lead.state",
                "lead.city",
                "lead.country",
                "lead.id",
                "recipientCompany.companyName",
                "recipientCompany.logoURL"
            ])
            .addSelect("generateMessage.id","generatedMessageId")
            .addSelect("lead.id","leadId")
            .orderBy("generateMessage.createdAt","DESC")
        
        const pending = await query
            .limit(recordsOnPage)
            .offset((page - 1) * recordsOnPage)
            .getRawMany();
        const count = await query.getCount();

        for(const p of pending) {
            const followups = await this.followupRepository.find({
                where:{
                    generatedMessageId: p.generatedMessageId,
                    isDeleted: false
                },
                select:["id","body","subject","followupNumber"]
            });
            
            const organizationLead = await this.leadManagementService.getTalkingPointsForLead(user.organizationIds[0].id,p.leadId);

            p.talkingPoints = organizationLead.talkingPoints
            p.followups = followups;
    }

        return {
            totalRecords: count,
            totalPages: Math.ceil(count / recordsOnPage),
            currentPage: page,
            recordsOnPage: recordsOnPage > count ? count : recordsOnPage,
            content: pending
        };
    }

    async getGeneratedMessageById(id:number,customQueryRunner?:CustomQueryRunner){
        if(customQueryRunner){
            return customQueryRunner.read(GenerateMessage,{
                where:{id:id},
                relations: [
                    'campaign',
                    'campaign.campaignSettings',
                    'lead',
                    'campaign.userOrganization.organization',
                    'followups'
                ]
            });
        }
        
        return this.generatedMessageRepository.findOne({
            where: {id: id},
            relations: [
                'campaign',
                'campaign.campaignSettings',
                'lead',
                'campaign.userOrganization.organization',
                'followups'
            ]
        });
    }

    async updateMessages(updateDto:RequestUpdateMessageDto){
        const customQueryRunner = new CustomQueryRunner();
        await customQueryRunner.startTransaction("READ UNCOMMITTED");

        try{
            this.logger.debug(`Updating message: ${updateDto.generatedMessageId}`);
            const newMessage = await this.updateGeneratedMessage(updateDto,customQueryRunner);
            const oldMessage = await this.getGeneratedMessageById(newMessage.parentMessageId,customQueryRunner);

            this.logger.debug(`oldMessage: ${oldMessage.id}`);
            this.logger.debug(`newMessage: ${newMessage.id}`);
            await this.updateFollowups(oldMessage,newMessage,updateDto,customQueryRunner);

            await customQueryRunner.commitTransaction();
            return this.getGeneratedMessageById(newMessage.id);
        }
        catch(error){
            this.logger.error(error);
            await customQueryRunner.rollbackTransaction();
            this.logger.error(`Error updating message: ${error}`);
            throw new BadRequestException(`Error updating message: ${error}`);
        }
        finally{
            await customQueryRunner.release();
        }
    }

    async updateFollowups(oldMessage:GenerateMessage,newMessage:GenerateMessage,updateDto:RequestUpdateMessageDto,customQueryRunner:CustomQueryRunner){
        this.logger.debug(`Updating followups for message: ${oldMessage.id}`);
        const existingFollowups = await customQueryRunner.readMany(Followups,{
            where:{
                generatedMessageId: oldMessage.id,
                isDeleted: false,
                isCurrent: true
            }
        });

        this.logger.debug(`existingFollowups: ${existingFollowups.length}`);

        const followupsToUpdate = updateDto.followups.map(f=>f.followupId);
        
        this.logger.debug(`followupsToUpdate: ${followupsToUpdate.length}`);

        const followupsNotToUpdate = existingFollowups.filter(f=>!followupsToUpdate.includes(f.id));

        this.logger.debug(`followupsNotUpdate: ${followupsNotToUpdate.length}`);

        for(const f of followupsNotToUpdate){
            f.generatedMessageId = newMessage.id;
            customQueryRunner.create(Followups,f);
        }

        for(const f of updateDto.followups){
            this.logger.debug(`Updating followup: ${f.followupId}`);
            const newFollowup = new Followups();
            const oldFollowup = await customQueryRunner.read(Followups,{
                where:{
                    id:f.followupId,
                    isCurrent: true,
                }
            });
            if(!oldFollowup){
                throw new NotFoundException("Followup not found");
            }

            newFollowup.body = f.body ? f.body : oldFollowup.body;    
            newFollowup.subject = f.subject ? f.subject : oldFollowup.subject;
            newFollowup.followupNumber = oldFollowup.followupNumber;
            newFollowup.parentId = oldFollowup.parentId ? oldFollowup.parentId : oldFollowup.id;
            newFollowup.isCurrent = true;
            newFollowup.version = oldFollowup.version + 1;
            newFollowup.generatedMessageId = newMessage.id

            oldFollowup.isCurrent = false;
            oldFollowup.status = FollowupStatus.REJECTED

            await customQueryRunner.create(Followups,oldFollowup);
            await customQueryRunner.create(Followups,newFollowup);
        }
    }

    async updateGeneratedMessage(updateDto:RequestUpdateMessageDto,customQueryRunner:CustomQueryRunner){
        const oldMessage = await this.generatedMessageRepository.findOne({
            where:{
                id:updateDto.generatedMessageId,
                isCurrent: true,
                isDiscarded: false
            },
            relations:[
                'lead',
                'campaign',
                'followups'
            ]
        });

        if(!oldMessage){
            throw new NotFoundException("Message not found");
        }

        const newMessage = new GenerateMessage();
        
        newMessage.body = updateDto.body ? updateDto.body : oldMessage.body;    
        newMessage.subject = updateDto.subject ? updateDto.subject : oldMessage.subject;
        
        newMessage.lead = oldMessage.lead;
        newMessage.campaign = oldMessage.campaign;
        newMessage.status = oldMessage.status;
        newMessage.version = oldMessage.version + 1;
        newMessage.parentMessageId = oldMessage.parentMessageId ? oldMessage.parentMessageId : oldMessage.id;
        newMessage.isCurrent = true;

        oldMessage.isCurrent = false;
        oldMessage.isDeleted = true;
        oldMessage.status = EmailStatus.REJECTED
        
        await customQueryRunner.create(GenerateMessage,oldMessage);
        const newGeneratedMessage = await customQueryRunner.create(GenerateMessage,newMessage);
        
        return this.getGeneratedMessageById(newGeneratedMessage.id,customQueryRunner);
    }

    async createGeneratedMessage(generatedMessageDto:GenerateMessageDto){
        const newGeneratedMessage = this.generatedMessageRepository.create(generatedMessageDto);
        return this.generatedMessageRepository.save(newGeneratedMessage);
    }
    
    async approveMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.APPROVED;
        return this.generatedMessageRepository.save(message);
    }

    async rejectMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.REJECTED;
        return this.generatedMessageRepository.save(message);
    }

    async scheduleMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.SCHEDULED;
        return this.generatedMessageRepository.save(message);
    }

    async sendMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.SENT;
        return this.generatedMessageRepository.save(message);
    }

    async discardMessageForLead(leadId:number){
        const messages = await this.generatedMessageRepository.find({
            where:{
                leadId: leadId,
                isDeleted: false,
                isCurrent: true,
                isDiscarded: false
            }
        });
        
        for (const message of messages) {
            message.isDiscarded = true;
        }
        
        return this.generatedMessageRepository.save(messages);
    }

    async undiscardMessageForLead(leadId:number){
        const messages = await this.generatedMessageRepository.find({
            where:{
                leadId: leadId,
                isDeleted: false,
                isCurrent: true,
                isDiscarded: true
            }
        });

        for (const message of messages) {
            message.isDiscarded = false;
        }

        return this.generatedMessageRepository.save(messages);
    }
}