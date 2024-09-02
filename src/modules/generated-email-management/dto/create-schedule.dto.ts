import { IsEnum, IsNumber, IsString, ValidateNested } from "class-validator";
import { ScheduleStatus } from "./scheduleStatus.enum";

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