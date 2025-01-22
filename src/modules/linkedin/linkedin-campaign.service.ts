import { Injectable } from "@nestjs/common";
import { LinkedinCampaignRepository } from "./respositories/linkedin-campaign.repository";
import { CreateLinkedinCampaignDto } from "./dto/create-linkedin-campaign.dto";
import { LinkedinCampaign } from "./entities/linkedin-campaign.entity";

@Injectable()
export class LinkedinCampaignService {
    constructor(
        private readonly linkedinCampaignRepository: LinkedinCampaignRepository
    ) {}

    async connectLinkedinCampaign(linkedinCampaign: CreateLinkedinCampaignDto): Promise<LinkedinCampaign> {
        return this.linkedinCampaignRepository.create(linkedinCampaign);
    }

    async disconnectLinkedinCampaign(campaignId: number, linkedinAccountId: number): Promise<void> {
        return this.linkedinCampaignRepository.delete(campaignId, linkedinAccountId);
    }

    async getLinkedinAccountsByCampaignId(campaignId: number): Promise<LinkedinCampaign[]> {
        return this.linkedinCampaignRepository.getLinkedinAccountsByCampaignId(campaignId);
    }
}