import { Injectable,Inject } from "@nestjs/common";
import { GenerateMessage } from "./entities/generateMessage.entity";
import { In, Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { Organization } from "../organization/entities/organization.entity";
import { LeadManagementService } from "../lead-management/leadManagement.service";
import { EmailStatus } from "./dto/statuses.enum";
import { CampaignsService } from "../campaign-v2/campaigns.service";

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
            ]
        });
    }

    async approveMessage(id:number){
        const message = await this.getGeneratedMessageById(id);
        message.status = EmailStatus.APPROVED;
        return this.generatedMessageRepository.save(message);
    }
}