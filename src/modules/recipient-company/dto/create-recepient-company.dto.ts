import { IsString, IsOptional, IsUrl, IsArray } from 'class-validator';

export class RecipientCompanyDto {
    @IsString()
    referenceId: string;

    @IsString()
    companyName: string;

    @IsOptional()
    @IsUrl()
    website?: string;

    @IsOptional()
    @IsUrl()
    linkedinURL?: string;

    @IsOptional()
    @IsUrl()
    facebookURL?: string;

    @IsOptional()
    @IsUrl()
    twitterURL?: string;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    phoneNumbers?: string[];

    @IsOptional()
    @IsUrl()
    logoURL?: string;

    @IsOptional()
    @IsString()
    primaryDomain?: string;
}
