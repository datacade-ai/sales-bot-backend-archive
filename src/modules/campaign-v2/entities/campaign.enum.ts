import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNumber, IsString } from "class-validator";

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export class FollowupObject {
    order: number;
    daysAfter: number;
}

export enum ProductService{
    PRODUCT = "product",
    SERVICE = "service"
}

export class EmployeeRange {
    minimum: number;
    maximum: number;
}

export enum ContentType {
    EMAIL = "email",
    FOLLOWUP = "followup",
    SUBJECT = "subject",
    LINKEDIN_MESSAGE = "linkedin_message",
    LINKEDIN_FOLLOWUP = "linkedin_followup",
    LINKEDIN_CONNECTION_MESSAGE = "linkedin_connection_message"
}

export class EmailInstructions{
    @ApiProperty()
    @IsEnum(ContentType)
    type: ContentType

    @ApiProperty()
    @IsNumber()
    order: number

    @ApiProperty()
    @IsString()
    instruction: string
}
