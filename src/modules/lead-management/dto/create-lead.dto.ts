import { IsString, IsOptional, IsEmail, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { LeadSource } from 'src/modules/campaign-v2/enum/lead-source';

export class LeadDto {

    @IsString()
    referenceId: string;

    @IsString()
    firstName: string;

    @IsString()
    lastName: string;

    @IsOptional()
    @IsString()
    linkedinURL?: string;

    @IsString()
    title: string;

    @IsOptional()
    @IsString()
    photoURL?: string;

    @IsOptional()
    @IsString()
    twitterURL?: string;

    @IsOptional()
    @IsString()
    githubURL?: string;

    @IsOptional()
    @IsString()
    facebookURL?: string;

    @IsOptional()
    @IsString()
    headline?: string;

    @IsEmail()
    email: string;

    @IsOptional()
    @IsString()
    state?: string;

    @IsOptional()
    @IsString()
    city?: string;

    @IsOptional()
    @IsString()
    country?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    phoneNumbers?: string[];

    @IsOptional()
    @ValidateNested()
    @Type(() => RecipientCompany)
    recipientCompany?: RecipientCompany;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    mxRecords?: string[];

    @IsOptional()
    @IsString()
    smtpProvider?: string;

    @IsOptional()
    @IsString()
    leadSource?: LeadSource;
}
