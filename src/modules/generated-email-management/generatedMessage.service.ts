import { Injectable,Inject, forwardRef, NotFoundException, Logger } from "@nestjs/common";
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

    async getGeneratedMessageById(id:number){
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

    async updateGeneratedMessage(updateDto:RequestUpdateMessageDto){
        const oldMessage = await this.generatedMessageRepository.findOne({
            where:{
                id:updateDto.generatedMessageId
            },
            relations:[
                'lead',
                'campaign'
            ]
        }
    );

        const newMessage = new GenerateMessage();
        
        newMessage.body = updateDto.body ? updateDto.body : oldMessage.body;    
        newMessage.subject = updateDto.subject ? updateDto.subject : oldMessage.subject;
        
        newMessage.lead = oldMessage.lead;
        newMessage.campaign = oldMessage.campaign;
        newMessage.status = oldMessage.status;
        newMessage.version = oldMessage.version + 1;
        newMessage.parentMessageId = oldMessage.id;
        newMessage.isCurrent = true;

        oldMessage.isCurrent = false;
        oldMessage.isDeleted = true;
        oldMessage.status = EmailStatus.REJECTED
        
        await this.generatedMessageRepository.save(oldMessage);
        const newGeneratedMessage = await this.generatedMessageRepository.save(newMessage);
        
        return this.getGeneratedMessageById(newGeneratedMessage.id);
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