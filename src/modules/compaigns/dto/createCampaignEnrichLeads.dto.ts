import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateCampaignEnrichLeadsDto {
    @IsNumber()
    @IsNotEmpty()
    campaignId: number;
    
    @IsString()
    @IsNotEmpty()
    emailAddress: string;
}