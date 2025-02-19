import { IsBoolean, IsDate, IsEmail, IsNumber, IsOptional, IsString } from 'class-validator';
import { LeadStatus } from 'src/modules/lead-management/platform/enum/lead-status.enum';

export class ReturnLeadGridDto {
  @IsBoolean()
  isDiscarded: boolean;

  @IsNumber()
  leadId: number;

  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsOptional()
  @IsString()
  photoURL?: string;

  @IsEmail()
  email: string;

  @IsOptional()
  @IsString()
  companyName?: string;

  @IsString()
  campaignName: string;

  @IsOptional()
  @IsDate()
  lastCommunication?: Date;

  @IsDate()
  campaignCreatedAt: Date;

  leadStatus:LeadStatus; 

  organizationLeadId:number;
}
