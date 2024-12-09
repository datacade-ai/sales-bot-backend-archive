import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";

export class CampaignLeadGenerationDto {
    campaign:Campaign;
    organizationId:number;
    isNewCampaign:boolean;
}