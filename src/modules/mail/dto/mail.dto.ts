import { IsDate, IsNotEmpty,IsNumber,IsOptional,IsString,IsEnum } from "class-validator";
import { Hosts } from "../entities/mailHosts.enum";
import { Organizations } from "src/modules/organization/entities/organization.entity";
import { MailboxStatus } from "./mailbox-status.dto";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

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

    @IsNumber()
    @IsOptional()
    organizationId?: number;

    @IsString()
    @IsNotEmpty()
    accessToken: string;

    @IsString()
    @IsNotEmpty()
    refreshToken: string;

    @IsDate()
    @IsNotEmpty()
    accessTokenExpires: Date;

    @IsEnum(MailboxStatus)
    @IsNotEmpty()
    status: MailboxStatus;

    @IsNumber()
    @IsOptional()
    baseColumn?: BaseEmbeddedEntity;
}