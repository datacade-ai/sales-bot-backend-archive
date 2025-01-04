import { IsString, IsEnum, IsOptional, ValidateNested, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';
import { EmailStatus } from '../dto/statuses.enum';
import { Campaign } from 'src/modules/campaign-v2/entities/campaigns.entity';
import { Lead } from 'src/modules/lead-management/entities/leads.entity';

export class GenerateMessageDto {

    @ValidateNested()
    @Type(() => Lead)
    leadId: number;

    @IsString()
    body: string;

    @IsString()
    subject: string;

    @IsOptional()
    @IsEnum(EmailStatus)
    status?: EmailStatus = EmailStatus.PENDING;

    @ValidateNested()
    @Type(() => Campaign)
    campaignId: number;

    @IsNumber()
    userOrganizationId: number;

    createdAt?: Date;
}
