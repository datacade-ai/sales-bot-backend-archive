import { Type } from 'class-transformer';
import { IsString, IsNotEmpty,IsNumber,IsArray, IsEnum, ValidateNested, ArrayNotEmpty, Min, Max } from 'class-validator';
import { Campaign } from '../entities/campaigns.entity';
import { ApiProperty } from '@nestjs/swagger';
import { ProductService } from '../entities/campaignsDetails.entity';
import { EmailInstructions } from '../entities/campaign.enum';

export class CampaignDetailsDto {
    campaign?: Campaign;

    @ApiProperty()
    @IsNotEmpty()
    @IsString({each: true})
    @ArrayNotEmpty()
    @IsArray()
    painPoints: string[];

    @ApiProperty()
    @IsNotEmpty()
    @IsString({each: true})
    @ArrayNotEmpty()
    @IsArray()
    keyFeatures: string[];

    @ApiProperty()
    @IsNotEmpty()
    @IsString({each: true})
    @ArrayNotEmpty()
    @IsArray()
    proofPoints:string[]

    createdBy?: number;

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
    @IsNotEmpty()
    @IsNumber()
    toneId: number;

    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    personalityId: number;

    @ApiProperty()
    @IsNotEmpty()
    @IsNumber()
    languageId: number;

    @ApiProperty()
    @IsArray()
    @ValidateNested({each: true})
    @Type(() => EmailInstructions)
    @ArrayNotEmpty()
    instructions: EmailInstructions[];

    @ApiProperty( { type: Number } )
    @Min(5)
    @Max(50)
    @IsNumber()
    @IsNotEmpty()
    leadsPerDay: number;
}
