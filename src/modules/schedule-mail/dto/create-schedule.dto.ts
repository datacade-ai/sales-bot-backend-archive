import { IsEnum, IsNumber, IsString } from "class-validator";
import { ScheduleStatus } from "../enum/schedule-status.enum";

export class CreateScheduleDto {

    @IsString()
    to: string;
    
    @IsNumber()
    contentId: number;
    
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