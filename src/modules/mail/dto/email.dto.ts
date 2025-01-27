import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class EmailDto {
    @IsNotEmpty()
    to: string;

    @IsEmail()
    @IsNotEmpty()
    subject?: string;

    @IsString()
    @IsNotEmpty()
    message: string;

    @IsString()
    threadId?: string;
}