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

    async getLinkedinAccountsByCampaignId(campaignId: number): Promise<LinkedinCampaign[]> {
        const account = this.repository.find({
            where: { 
                campaignId, 
                isDeleted: false
            },
            relations: {
                linkedinAccount: true, 
                campaign: {
                    organizationLeads: true
                }
            }
        });
        return account;
    }
}