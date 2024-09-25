import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean, IsArray, IsEnum, ValidateNested } from 'class-validator';
import { Campaign } from '../entities/campaigns.entity';
import { Persona } from '../entities/personas.entity';
import { ApiProperty } from '@nestjs/swagger';
import { CreatePersonaDto } from './create-persona.dto';
import { Approch } from './approch.enum';
import { ProductService } from '../entities/campaignsDetails.entity';

export class CampaignDetailsDto {
    campaign?: Campaign;

    @ApiProperty({ type: CreatePersonaDto, isArray: true })
    @ValidateNested()
    @Type(() => CreatePersonaDto)
    personas?: CreatePersonaDto[];

    createdBy?: number;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    @IsEnum(Approch)
    approach: Approch;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    @IsEnum(ProductService)
    targetCompanyProductService: ProductService;

    @ApiProperty()
    @IsNotEmpty()
    @IsString()
    productServiceDescription: string;

    @ApiProperty()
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
    @IsArray()
    @IsString({ each: true })
    jobTitles: string[];

    @ApiProperty()
    @IsArray()
    @IsString({ each: true })
    painPoints: string[];

    @ApiProperty()
    @IsArray()
    @IsString({ each: true })
    keyFeatures: string[];

    @ApiProperty()
    @IsArray()
    @IsString({ each: true })
    proofPoints: string[];
}
