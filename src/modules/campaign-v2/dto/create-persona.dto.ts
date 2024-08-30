import { IsString, IsArray, IsInt, ArrayNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePersonaDto {
    @ApiProperty({ type: 'string' })
    @IsString()
    name: string;

    @ApiProperty()  
    @IsArray()
    @IsString({ each: true })
    jobTitles: string[];

    @ApiProperty()
    @IsArray()
    @IsString({ each: true })
    function: string[];

    @ApiProperty()  
    @IsArray()
    @IsString({ each: true })
    seniority: string[];

    @ApiProperty({type:Number, isArray:true})
    @IsArray()
    @IsInt({ each: true })
    @ArrayNotEmpty()
    painPointsMapping: number[];

    @ApiProperty({type:Number, isArray:true})
    @IsArray()
    @IsInt({ each: true })
    @ArrayNotEmpty()
    keyFeaturesMapping: number[];

    @ApiProperty({type:Number, isArray:true})
    @IsArray()
    @IsInt({ each: true })
    @ArrayNotEmpty()
    proofPointsMapping: number[];
}