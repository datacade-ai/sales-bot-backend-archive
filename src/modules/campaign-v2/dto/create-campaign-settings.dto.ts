import { IsNumber, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { Campaign } from '../entities/campaigns.entity';

export class CampaignSettingsDto {
    @IsString()
    _allowSendingFrom: string;

    @IsString()
    _allowSendingTo: string;

    @Type(()=>Campaign)
    campaign?: Campaign;

    @IsNumber()
    createdBy:number;
}