import { Is } from 'sequelize-typescript';
import { CampaignEmailStatus } from './campaignEmailStatus.enum';
import { IsNotEmpty, IsString, IsNumber, IsOptional } from 'class-validator';
import { CampaignEmail } from '../entities/campaignEmail.entity';
import { ENUM } from 'sequelize';

export class CreateCampaignEmailDto implements Partial<CampaignEmail> {
    @IsNumber()
    @IsNotEmpty()
    campaignId: number;
    
    @IsString()
    @IsNotEmpty()
    body: string;

    @IsString()
    @IsNotEmpty()
    subject: string;

    @IsString()
    @IsOptional()
    status?: CampaignEmailStatus;
}