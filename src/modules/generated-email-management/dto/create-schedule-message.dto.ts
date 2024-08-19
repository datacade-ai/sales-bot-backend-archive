import { Type } from 'class-transformer';
import { IsNotEmpty } from 'class-validator';
import { GenerateMessage } from '../entities/generateMessage.entity';
export class CreateSendingScheduleDto {

    @Type(() => GenerateMessage)
    @IsNotEmpty()
    generatedMessage: GenerateMessage;

    @IsNotEmpty()
    @Type(() => Date)
    scheduledTime: Date;
}