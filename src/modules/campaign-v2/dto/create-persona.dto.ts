import { IsString, IsArray, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePersonaDto {
    @ApiProperty({ type: 'string' })
    @IsString()
    @IsNotEmpty({each:true})   
    name: string;

    @ApiProperty()  
    @IsArray()
    @IsString({ each: true })
    @IsNotEmpty({each:true})   
    jobTitles: string[];

    @ApiProperty()  
    @IsArray()
    @IsString({ each: true })
    @IsNotEmpty({each:true})   
    seniority: string[];

    @ApiProperty({type: String})
    @IsString({each:true})
    @IsNotEmpty({each:true})   
    painPoints: string[];

    @ApiProperty({type: String})
    @IsString({each:true})
    @IsNotEmpty({each:true})    
    keyFeatures: string[];

    @ApiProperty({type: String})
    @IsString({each:true})
    @IsNotEmpty({each:true})
    proofPoints:string[]
}