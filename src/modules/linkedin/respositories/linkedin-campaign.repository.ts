import { Repository } from "typeorm";
import { LinkedinCampaign } from "../entities/linkedin-campaign.entity";
import { CreateLinkedinCampaignDto } from "../dto/create-linkedin-campaign.dto";
import { InjectRepository } from "@nestjs/typeorm";

export class LinkedinCampaignRepository {
    constructor(
        @InjectRepository(LinkedinCampaign)
        private readonly repository: Repository<LinkedinCampaign>
    ) {}

    async create(linkedinCampaign: CreateLinkedinCampaignDto): Promise<LinkedinCampaign> {
        const newLinkedinCampaign = this.repository.create(linkedinCampaign);
        return this.repository.save(newLinkedinCampaign);
    }

    async delete(campaignId: number, linkedinAccountId: number): Promise<void> {
        await this.repository.update({campaignId, linkedinAccountId}, { isDeleted: true });
    }

    async getLinkedinAccountsByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinCampaign[]> {
        return this.repository.find({
            where: { campaign:{
                organizationLeads:{
                    id: organizationLeadId
                }
            }},
            relations: {
                linkedinAccount: true, 
                campaign: {
                    organizationLeads: true
                }
            }
        });
    }
}