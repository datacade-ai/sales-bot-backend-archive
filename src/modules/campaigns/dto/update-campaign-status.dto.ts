import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class UpdateCampaignStatusDto {
    @IsString()
    @IsNotEmpty()
    status: string;

    @IsString()
    @IsNotEmpty()
    reason: string;
}
