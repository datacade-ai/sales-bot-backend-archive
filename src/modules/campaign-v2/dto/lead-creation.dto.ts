import { IsString, IsNotEmpty, IsOptional, IsUrl, IsEmail, IsArray, ValidateNested, IsInt } from 'class-validator';
import { RecipientCompanyCreationDto } from './recipient-company-creation.dto';
import { EmployeeHistoryCreationDto } from './employee-history-creation.dto';
import { Type } from 'class-transformer';

export class LeadCreationDto {
  @IsString()
  @IsNotEmpty()
  id: string;

  @IsString()
  @IsNotEmpty()
  first_name: string;

  @IsString()
  @IsNotEmpty()
  last_name: string;

  @IsString()
  @IsOptional()
  @IsUrl()
  linkedin_url?: string;

  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  @IsUrl()
  photo_url?: string;

  @IsString()
  @IsOptional()
  @IsUrl()
  twitter_url?: string;

  @IsString()
  @IsOptional()
  @IsUrl()
  github_url?: string;

  @IsString()
  @IsOptional()
  @IsUrl()
  facebook_url?: string;

  @IsString()
  @IsOptional()
  headline?: string;

  @IsString()
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsOptional()
  state?: string;

  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  country?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  phone_numbers?: string[];

  @IsString()
  @IsOptional()
  smtp_provider?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  mx_records?: string[];

  @IsNotEmpty()
  @ValidateNested()
  @Type(() => RecipientCompanyCreationDto)
  recipient_company:RecipientCompanyCreationDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmployeeHistoryCreationDto)
  lead_employment_history:EmployeeHistoryCreationDto[];

  @Type(() => Number)
  @IsInt()
  persona_id: number;
}
