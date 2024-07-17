import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class EmailDto {

    @IsNotEmpty()
    to: string|number;

    @IsEmail()
    @IsNotEmpty()
    subject: string;

    @IsString()
    @IsNotEmpty()
    message: string;
}