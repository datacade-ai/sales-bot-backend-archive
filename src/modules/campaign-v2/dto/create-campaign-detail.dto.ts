import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean, IsArray, IsEnum } from 'class-validator';
import { Campaign } from '../entities/campaigns.entity';
import { Persona } from '../entities/personas.entity';
import { ApiProperty } from '@nestjs/swagger';
import { CreatePersonaDto } from './create-persona.dto';
import { Approch } from './approch.enum';
import { ProductService } from '../entities/campaignsDetails.entity';

export class CampaignDetailsDto {

    @ApiProperty()
    @Type(() => Campaign)
    campaign?: Campaign;

    @ApiProperty({ type: CreatePersonaDto, isArray: true })
    @Type(() => CreatePersonaDto)
    personas?: CreatePersonaDto[];

    @IsNumber()
    createdBy?: number;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    approach: Approch;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    targetCompanyProductService: ProductService;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    productServiceDescription: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    purpose: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    productServiceName: string;

    @ApiProperty()
    @IsNotEmpty()
    @IsEnum(ProductService)
    productService: ProductService;

    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    pricePerYearUSD: number;

    @ApiProperty()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    jobTitles: string[];

    @ApiProperty()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    painPoints: string[];

    @ApiProperty()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    keyFeatures: string[];

    @ApiProperty()
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    proofPoints: string[];
}
