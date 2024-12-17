import { IsArray, IsNotEmpty } from "class-validator";

import { IsNumber } from "class-validator";
import { LeadListDto } from "src/modules/campaign-v2/dto/lead-upload.dto";
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";

export class CreateLeadListDto {
    @IsNumber()
    @IsNotEmpty()
    campaign: Campaign;

    @IsNumber()
    @IsNotEmpty()
    userOrganizationId: number;

    @IsArray( { each: true } )
    @IsNotEmpty()
    leads: LeadListDto[]
}