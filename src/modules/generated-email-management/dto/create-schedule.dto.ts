import { IsDate, IsEnum, IsNumber, IsString, ValidateNested } from "class-validator";
import { GenerateMessage } from "../entities/generateMessage.entity";
import { ScheduleStatus } from "./scheduleStatus.enum";
import { Organization } from "src/modules/organization/entities/organization.entity";

export class CreateScheduleDto {

    @IsString()
    to: string;
    
    @ValidateNested()
    generatedMessageId: number;
    
    @IsString()
    timezone: string;

    @IsString()
    sendingFrom: string;

    @IsString()
    sendingTo: string;
    
    @IsEnum(ScheduleStatus)
    status: ScheduleStatus;

    @IsNumber()
    organizationId: number;
}