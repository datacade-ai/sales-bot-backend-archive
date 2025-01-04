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

export class EmailInstructions{
    @ApiProperty()
    @IsEnum(["email", "followup", "subject"])
    type: "email" | "followup" | "subject"

    @ApiProperty()
    @IsNumber()
    order: number

    @ApiProperty()
    @IsString()
    instruction: string
}
