import { CampaignSettingsDto } from "./create-campaign-settings.dto";
import { CampaignDetailsDto } from "./create-campaign-detail.dto";
import { SearchParamsDto } from "./search-params.dto";
import { CreateCampaignDto } from "./create-campaign.dto";
import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsBoolean, IsEnum, IsNotEmpty, IsNumber, IsOptional, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { LeadSource } from "../enum/lead-source";
import { PeopleFiltersDto, CompaniesFiltersDto } from "../../lead-management/lead-providers/dto/ocean-search-params.dto";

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

    @ApiProperty({ type: PeopleFiltersDto })
    @ValidateNested()
    @Type(() => PeopleFiltersDto)
    peopleFilters: PeopleFiltersDto;

    @ApiProperty({ type: CompaniesFiltersDto })
    @ValidateNested()
    @Type(() => CompaniesFiltersDto)
    companiesFilters: CompaniesFiltersDto;

    @ApiProperty({ type: Number, isArray: true })
    @Type(() => Number)
    @IsArray()
    @IsNumber({},{each:true})
    campaignMailboxes: number[];

    @ApiProperty({ type: Number, isArray: true })
    @Type(() => Number)
    @IsArray()
    @IsNumber({},{each:true})
    @IsOptional()
    campaignLinkedinAccounts: number[];

    @ApiProperty({ type: String, enum: LeadSource })
    @IsEnum(LeadSource)
    @IsNotEmpty()
    leadSource: LeadSource;

    @ApiProperty({ type: Number })
    @IsNumber()
    @IsNotEmpty()
    workflowId: number;

    @ApiProperty({ type: Number })
    @IsNumber()
    @IsOptional()
    totalEstimatedLeads: number;

    @ApiProperty({ type: Boolean })
    @IsBoolean()
    @IsOptional()
    isPhoneEnrichEnabled: boolean;

    @ApiProperty({ type: Boolean })
    @IsBoolean()
    @IsOptional()
    isEmailEnrichEnabled: boolean;
}