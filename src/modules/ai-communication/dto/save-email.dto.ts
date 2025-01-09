import { Type } from "class-transformer";
import { IsEnum, IsNotEmpty, IsNumber, ValidateNested } from "class-validator";
import { Lead } from "src/modules/lead-management/entities/leads.entity";
import { LinkedinTypes } from "src/modules/linkedin-messages/entities/linkedin-content.entity";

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

export enum Types {
    FOLLOWUP = "followup", 
    EMAIL = "email",
    LINKEDIN_MESSAGE = LinkedinTypes.LINKEDIN_MESSAGE,
    LINKEDIN_FOLLOWUP = LinkedinTypes.LINKEDIN_FOLLOWUP,
    LINKEDIN_CONNECTION_MESSAGE = LinkedinTypes.LINKEDIN_CONNECTION_MESSAGE
}

export class Content {
    @IsNotEmpty()
    @IsEnum(Types)
    type: Types;

    @IsNotEmpty()
    body: string;

    @IsNotEmpty()
    subject: string;

    @IsNotEmpty()
    order: number;
}

export class SaveGeneratedMessageDto {
    @IsNotEmpty()
    contents: Content[];

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => SaveGeneratedMessageContext)
    context: SaveGeneratedMessageContext;
}