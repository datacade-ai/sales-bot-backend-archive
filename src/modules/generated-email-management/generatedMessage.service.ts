import { Injectable,Inject } from "@nestjs/common";
import { GenerateMessage } from "./entities/generateMessage.entity";
import { In, Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { Organization } from "../organization/entities/organization.entity";
import { LeadManagementService } from "../lead-management/leadManagement.service";
import { EmailStatus } from "./dto/statuses.enum";
import { CampaignsService } from "../campaign-v2/campaigns.service";
import { GetScheduledMessagesDto } from "./dto/get-scheduled-messages.dto";


@Injectable()
export class GeneratedMessageService {
    constructor(
        @InjectRepository(GenerateMessage)
        private readonly generatedMessageRepository: Repository<GenerateMessage>,

        @Inject(LeadManagementService)
        private readonly leadManagementService: LeadManagementService,

        @Inject(CampaignsService)
        private readonly campaignsService: CampaignsService
    ) {}

    async getPendingGeneratedMessages(user:PayloadDto){
        const organization:Organization = user.organizationIds[0]
        const campaigns = await this.campaignsService.getCampaignsForOrganization(organization.id);

        return this.generatedMessageRepository.find(
            {
                where:{
                    campaign: {id:In(campaigns.map(camp => camp.id))},
                    status: EmailStatus.PENDING
                },
                relations: [
                    'lead',
                    'lead.recipientCompany'
                ]
            }
        )
    }

    async getGeneratedMessageById(id:number){
        return this.generatedMessageRepository.findOne({
            where: {id: id},
            relations: [
                'campaign',
                'campaign.campaignSettings',
                'lead',
                'campaign.userOrganization.organization'
            ]
        });
    }

    async getScheduledMessages():Promise<GetScheduledMessagesDto[]>{
        const query = this.generatedMessageRepository
            .createQueryBuilder("generatedMessage")
            .leftJoinAndSelect("generatedMessage.campaign", "campaign")
            .leftJoinAndSelect("campaign.userOrganization", "userOrganization")
            .leftJoinAndSelect("userOrganization.organization", "organization")
            .leftJoinAndSelect("generatedMessage.lead", "lead")
            .leftJoinAndSelect("campaign.campaignSettings", "campaignSettings")
            .select("generatedMessage.id", "messageId")
            .addSelect("campaignSettings.allow_sending_from", "allowSendingFrom")
            .addSelect("campaignSettings.allow_sending_to", "allowSendingTo")
            .addSelect("lead.email", "email")
            .addSelect("organization.id", "organizationId")
            .addSelect("generatedMessage.body", "body")
            .addSelect("generatedMessage.subject", "subject")
            .addSelect("lead.country", "country")
            .addSelect("lead.state", "state")
            .addSelect("lead.city", "city")
            .where("generatedMessage.status = :status", {status: EmailStatus.SCHEDULED})

        return await query.getRawMany();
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
}