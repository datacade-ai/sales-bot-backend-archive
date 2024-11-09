import { IsString, IsNotEmpty, IsOptional, IsUrl, IsEmail, IsArray } from 'class-validator';

export class LeadCreationDto {
  @IsString()
  @IsNotEmpty()
  reference_id: string;

  @IsString()
  @IsNotEmpty()
  first_name: string;

  @IsString()
  @IsNotEmpty()
  last_name!: string;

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
}