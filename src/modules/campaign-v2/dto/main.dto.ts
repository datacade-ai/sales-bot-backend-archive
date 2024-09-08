import { CampaignSettingsDto } from "./create-campaign-settings.dto";
import { CampaignDetailsDto } from "./create-campaign-detail.dto";
import { SearchParamsDto } from "./search-params.dto";
import { CreateCampaignDto } from "./create-campaign.dto";
import { ApiProperty } from "@nestjs/swagger";

export class MainCampaignDto {

    @ApiProperty({ type: CreateCampaignDto })
    campaign: CreateCampaignDto;

    @ApiProperty({ type: CampaignDetailsDto })
    campaignDetails: CampaignDetailsDto;

    @ApiProperty({ type: CampaignSettingsDto })
    campaignSettings: CampaignSettingsDto;

    @ApiProperty({ type: SearchParamsDto })
    searchParameters: SearchParamsDto;
}