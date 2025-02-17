import { IsOptional, IsString, IsDateString } from 'class-validator';

export class EmployeeHistoryCreationDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsOptional()
  @IsString()
  organizationName?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;
}