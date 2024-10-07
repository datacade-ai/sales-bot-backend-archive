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
    seniority: string[];

    @ApiProperty({type: String})
    @IsString({each:true})
    painPoints: string[];

    @ApiProperty({type: String})
    @IsString({each:true})
    keyFeatures: string[];
}