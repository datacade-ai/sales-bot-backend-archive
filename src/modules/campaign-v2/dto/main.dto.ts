import { CampaignSettingsDto } from "./create-campaign-settings.dto";
import { CampaignDetailsDto } from "./create-campaign-detail.dto";
import { SearchParamsDto } from "./search-params.dto";
import { CreateCampaignDto } from "./create-campaign.dto";
import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { LeadSource } from "../enum/lead-source";

export class MainCampaignDto {

    @ApiProperty({ type: CreateCampaignDto })
    @ValidateNested()
    @Type(() => CreateCampaignDto)
    campaign: CreateCampaignDto;

    @ApiProperty({ type: CampaignDetailsDto })
    @ValidateNested()
    @Type(() => CampaignDetailsDto)
    campaignDetails: CampaignDetailsDto;

    @ApiProperty({ type: CampaignSettingsDto })
    @ValidateNested()
    @Type(() => CampaignSettingsDto)
    campaignSettings: CampaignSettingsDto;

    @ApiProperty({ type: SearchParamsDto })
    @ValidateNested()
    @Type(() => SearchParamsDto)
    searchParameters: SearchParamsDto;

    @ApiProperty({ type: Number, isArray: true })
    @Type(() => Number)
    campaignMailboxes: number[];

    @ApiProperty({ type: String, enum: LeadSource })
    @IsEnum(LeadSource)
    @IsNotEmpty()
    leadSource: LeadSource;
}