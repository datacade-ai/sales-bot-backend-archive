import { IsDate, IsNotEmpty,IsNumber,IsOptional,IsString } from "class-validator";
import { Hosts } from "../entities/mailHosts.enum";

export class MailboxAccountDto {
    @IsNotEmpty()
    @IsNumber()
    userId?:number;

    @IsNotEmpty()
    @IsString()
    email: string;

    @IsNotEmpty()
    @IsString()
    host?: Hosts;

    @IsNumber()
    @IsOptional()
    createdBy?: number;

    @IsNumber()
    @IsOptional()
    updatedBy?: number;

    @IsString()
    @IsNotEmpty()
    accessToken: string;

    @IsString()
    @IsNotEmpty()
    refreshToken: string;

    @IsDate()
    @IsNotEmpty()
    accessTokenExpires: Date;
}