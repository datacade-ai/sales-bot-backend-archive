import { IsNotEmpty, IsString, IsEmail, IsNumber } from 'class-validator';

export class RequestEmailDto {

    @IsNotEmpty()
    @IsString()
    to: string;

    @IsNotEmpty()
    @IsString()
    subject: string;
    
    @IsNotEmpty()
    @IsString()
    message: string;

    @IsNotEmpty()
    @IsNumber()
    generatedMessageId: number;
}