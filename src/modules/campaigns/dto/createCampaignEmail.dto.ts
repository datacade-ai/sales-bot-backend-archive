import { Is } from 'sequelize-typescript';
import { CampaignEmailStatus } from './campaignEmailStatus.enum';
import { IsNotEmpty, IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateCampaignEmailDto {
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