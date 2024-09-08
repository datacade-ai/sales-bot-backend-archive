import { IsDate, IsNotEmpty,IsNumber,IsOptional,IsString } from "class-validator";
import { Hosts } from "../entities/mailHosts.enum";
import { Organizations } from "src/modules/organization/entities/organization.entity";

export class MailboxAccountDto {
    @IsNotEmpty()
    @IsNumber()
    userId?:number;

    @IsNotEmpty()
    @IsString()
    email: string;

    @IsNotEmpty()
    @IsString()
    host: Hosts;

    @IsNumber()
    @IsOptional()
    createdBy?: number;

    @IsNumber()
    @IsOptional()
    updatedBy?: number;

    @IsNumber()
    @IsOptional()
    organization?: Organizations;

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