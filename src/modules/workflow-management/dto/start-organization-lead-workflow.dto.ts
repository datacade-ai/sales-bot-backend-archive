import { IsNotEmpty, IsNumber } from "class-validator";

export class StartOrganizationLeadWorkflowDto {
    @IsNotEmpty()
    @IsNumber()
    organizationLeadId:number;

    @IsNotEmpty()
    @IsNumber()
    campaignId:number;
}