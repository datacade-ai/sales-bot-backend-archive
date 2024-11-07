import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, ValidateNested } from "class-validator";
import { MainCampaignDto } from "./main.dto";
import { Type } from "class-transformer";

export class CampaignEditDto {
    @ApiProperty({ type: Number })
    @IsNumber()
    @IsNotEmpty()
    parentId: number; 

    @ApiProperty({ type: MainCampaignDto })
    @IsNotEmpty()
    @ValidateNested()
    @Type(() => MainCampaignDto)     
    campaign:MainCampaignDto
}   