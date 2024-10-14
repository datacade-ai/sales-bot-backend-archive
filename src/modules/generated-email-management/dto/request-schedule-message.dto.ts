import { IsNumber } from "class-validator";

export class ScheduleMessageDto{
    @IsNumber()
    generatedMessageId:number;
}