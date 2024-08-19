import { IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { Campaign } from '../entities/campaigns.entity';

export class CampaignSettingsDto {
    @IsString()
    emailSendTime: Date;

    @IsString()
    timezone: string;

    @Type(()=>Campaign)
    campaign?: Campaign;

    @IsNumber()
    createdBy:number;
}