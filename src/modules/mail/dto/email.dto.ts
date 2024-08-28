import { IsEmail, IsNotEmpty, IsNumber, IsString } from 'class-validator';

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
    generatedMessageId?: number;

    @IsString()
    threadId?: string;
}