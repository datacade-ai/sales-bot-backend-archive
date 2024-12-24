import { IsInt } from "class-validator";

export class LeadCreationContextDto {
    @IsInt()
    campaignId:number;

    @IsInt()
    organizationId:number;

    @IsInt()
    personaId:number;
}