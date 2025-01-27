import { IsEnum, IsNumber, IsString } from "class-validator";
import { ScheduleStatus } from "../enum/schedule-status.enum";

export class CreateScheduleDto {

    @IsString()
    sendingTo: string;
    
    @IsNumber()
    contentId: number;
    
    @IsString()
    timezone: string;

    @IsEnum(ScheduleStatus)
    status: ScheduleStatus;
}