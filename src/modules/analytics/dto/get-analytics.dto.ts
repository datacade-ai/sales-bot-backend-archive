import { IsOptional } from "class-validator";;
import { Type } from 'class-transformer';

export class GetAnalyticsDto{
    @IsOptional()
    @Type(() => Date)
    startDate?: Date;

    @IsOptional()
    @Type(() => Date)
    endDate?: Date;

    @IsOptional()
    @Type(() => Number)
    parentCampaignId?: number;

    @IsOptional()
    @Type(() => Number)
    campaignId?: number;
}