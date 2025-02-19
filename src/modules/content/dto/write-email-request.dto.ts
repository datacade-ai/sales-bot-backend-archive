import { IsString, IsInt, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Lead } from 'src/modules/lead-management/platform/entities/leads.entity';
import { EmailInstructions } from 'src/modules/campaign-v2/entities/campaign.enum';

export class ApproachDto {
  @IsString()
  tone: string;

  @IsString()
  language: string;

  @IsString()
  personality: string;
}

export enum EmailType {
  EMAIL = 'email',
  FOLLOWUP = 'followup',
  SUBJECT = 'subject',
  LINKEDIN_MESSAGE = 'linkedin_message',
  LINKEDIN_FOLLOWUP = 'linkedin_followup',
  LINKEDIN_CONNECTION_MESSAGE = 'linkedin_connection_message',
}

export class ContextDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmailInstructions)
  instructions: EmailInstructions[];

  @IsOptional()
  lead?: Lead;

  @IsOptional()
  @IsInt()
  campaignId?: number;

  @IsOptional()
  @IsInt()
  userOrganizationId?: number;

  @IsOptional()
  @IsInt()
  leadId?: number;

  @IsOptional()
  @IsInt()
  organizationLeadId?: number;
}

export class WriteEmailRequestDto {
  @ValidateNested()
  @Type(() => ContextDto)
  context: ContextDto;

  @IsString()
  organization_name: string;

  @IsString()
  recipient_employee_name: string;

  @IsString()
  recipient_employee_title: string;

  @IsString()
  recipient_company_name: string;

  @IsString()
  product_service_description: string;

  @IsString()
  product_service_name: string;

  @IsString()
  product_service: string;

  @IsString()
  pain_point: string;

  @IsString()
  key_feature: string;

  @IsString()
  proof_point: string;

  @IsString()
  research: string;

  @ValidateNested()
  @Type(() => ApproachDto)
  approach: ApproachDto;
}
