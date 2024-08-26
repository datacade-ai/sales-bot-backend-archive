import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean, IsArray } from 'class-validator';
import { Campaign } from '../entities/campaigns.entity';

export class CampaignDetailsDto {

    @Type(()=>Campaign)
    campaign?: Campaign;

    @IsNumber()
    createdBy:number;

    @IsNotEmpty()
    @IsString()
    productServiceDescription: string;

    @IsNotEmpty()
    @IsString()
    purpose: string;

    @IsNotEmpty()
    @IsString()
    productServiceName: string;

    @IsNotEmpty()
    @IsString()
    productService: string;

    @IsNotEmpty()
    @IsNumber()
    pricePerYearUSD: number;

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    jobTitles: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    painPoints: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    keyFeatures: string[];

    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    proofPoints: string[];
}
