import { Type } from "class-transformer";
import { IsArray, IsEmail, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";
import { IsNotEmpty } from "class-validator";

export class LeadListDto {
    @IsString()
    @IsNotEmpty()
    firstName: string;

    @IsString()
    @IsNotEmpty()
    lastName: string;

    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsString()
    @IsNotEmpty()
    domain: string;

    @IsString()
    @IsOptional()
    title?: string;
}

export class LeadUploadDto {
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => LeadListDto)
    leads: LeadListDto[];

    @IsNumber()
    @IsNotEmpty()
    campaignId: number;
}