import { CampaignSettingsDto } from "./create-campaign-settings.dto";
import { CampaignDetailsDto } from "./create-campaign-detail.dto";
import { SearchParamsDto } from "./search-params.dto";
import { CreateCampaignDto } from "./create-campaign.dto";

export class MainCampaignDto {
    campaign: CreateCampaignDto;
    campaignDetails: CampaignDetailsDto;
    campaignSettings: CampaignSettingsDto;
    searchParameters: SearchParamsDto;
}