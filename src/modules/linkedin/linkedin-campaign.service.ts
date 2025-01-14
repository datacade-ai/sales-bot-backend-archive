import { Injectable } from "@nestjs/common";
import { LinkedinCampaignRepository } from "./respositories/linkedin-campaign.repository";
import { CreateLinkedinCampaignDto } from "./dto/create-linkedin-campaign.dto";
import { LinkedinCampaign } from "./entities/linkedin-campaign.entity";
import { LinkedinActionsService } from "./linkedin-actions.service";

@Injectable()
export class LinkedinCampaignService {
    constructor(
        private readonly linkedinCampaignRepository: LinkedinCampaignRepository,
        private readonly linkedinActionsService: LinkedinActionsService
    ) {}

    async connectLinkedinCampaign(linkedinCampaign: CreateLinkedinCampaignDto): Promise<LinkedinCampaign> {
        return this.linkedinCampaignRepository.create(linkedinCampaign);
    }

    async disconnectLinkedinCampaign(campaignId: number, linkedinAccountId: number): Promise<void> {
        return this.linkedinCampaignRepository.delete(campaignId, linkedinAccountId);
    }

    async selectLeastActiveLinkedinAccountByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinCampaign> {
        const accounts = await this.linkedinCampaignRepository.getLinkedinAccountsByOrganizationLeadId(organizationLeadId);
        const pendingActions = await this.linkedinActionsService.getPendingActionsPerLinkedinAccount(accounts.map(account => account.linkedinAccountId));
        return accounts.find(account => pendingActions[0].linkedinAccountId === account.linkedinAccountId);
    }
}