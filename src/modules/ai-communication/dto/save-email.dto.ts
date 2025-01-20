import { Type } from "class-transformer";
import { IsNotEmpty, IsNumber, ValidateNested } from "class-validator";
import { Lead } from "src/modules/lead-management/entities/leads.entity";

class SaveGeneratedMessageContext {
    @IsNotEmpty()
    @IsNumber()
    campaignId: number;

    @IsNotEmpty()
    lead: Lead;

    @IsNotEmpty()
    userOrganizationId: number;

    @IsNotEmpty()
    leadId: number;
}

export class SaveGeneratedMessageDto {
    @IsNotEmpty()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    contents: any

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => SaveGeneratedMessageContext)
    context: SaveGeneratedMessageContext;
}