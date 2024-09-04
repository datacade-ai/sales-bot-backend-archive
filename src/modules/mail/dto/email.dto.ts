import { IsEmail, IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { GenerateMessage } from 'src/modules/generated-email-management/entities/generateMessage.entity';

export class EmailDto {

    @IsNotEmpty()
    to: string;

    @IsEmail()
    @IsNotEmpty()
    subject?: string;

    @IsString()
    @IsNotEmpty()
    message: string;

    @IsNumber()
    generatedMessage: GenerateMessage;

    @IsString()
    threadId?: string;
}