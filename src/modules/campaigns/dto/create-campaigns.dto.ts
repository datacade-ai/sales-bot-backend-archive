import { IsBoolean, IsString, IsNumber, ValidateNested, IsObject, IsArray, ArrayNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

class NumEmployeesRangeDto {
    @IsNumber()
    minimum: number;

    @IsNumber()
    maximum: number;
}

class SearchParametersDto {
    @IsArray()
    @ArrayNotEmpty()
    keywords: string[];

    @IsArray()
    @ArrayNotEmpty()
    locations: string[];

    @IsObject()
    num_employees_range: NumEmployeesRangeDto;

    @IsNumber()
    lead_per_company: number;
}

class CampaignDetailsDto {

    @IsString()
    product_service_description: string;

    @IsArray()
    pain_points: string[];

    @IsArray()
    key_features: string[];

    @IsArray()
    proof_points: string[];

    @IsString()
    purpose: string;

    @IsString()
    product_service_name: string;

    @IsString()
    product_service: string;

    @IsNumber()
    price_per_year_usd: number;

    @IsArray()
    job_titles: string[];

    @IsBoolean()
    target_prev_leads: boolean;

    @IsObject()
    @ValidateNested()
    @Type(() => SearchParametersDto)
    search_parameters: SearchParametersDto;
}

class CampaignSettingsDto {
    @IsString()
    email_send_time: string;

    @IsString()
    timezone: string;
}

export class CreateCampaignDto {
    @IsString()
    name: string;

    @IsBoolean()
    is_deleted: boolean;

    @IsBoolean()
    is_active: boolean;

    @IsNumber()
    created_by: number;

    @IsNumber()
    duplicate_campaign_id: number;

    @ValidateNested()
    @Type(() => CampaignDetailsDto)
    campaign_details: CampaignDetailsDto;

    @ValidateNested()
    @Type(() => CampaignSettingsDto)
    campaign_settings: CampaignSettingsDto;
}
