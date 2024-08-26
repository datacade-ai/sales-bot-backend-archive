import { IsNumber, IsString } from "class-validator";
import { Is } from "sequelize-typescript";

export class ScheduleMessageDto{
    @IsNumber()
    generatedMessageId:number;
}