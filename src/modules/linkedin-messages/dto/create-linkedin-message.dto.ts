import { Type } from "class-transformer";
import { IsBoolean, IsNumber, ValidateNested } from "class-validator";
import { IsString } from "class-validator";

export class CreateLinkedinMessageDto {
    organizationLeadId: number;
    linkedinAccountId: number;
    campaignId: number;
    isIncoming: boolean;
    content: string;
}

export class MessageDto {
    @IsString()
    content: string;

    @IsBoolean()
    isIncoming: boolean;
}

export class ExternalCreateLinkedinMessageDto {
    @IsNumber()
    linkedinAccountId: number;

    @IsString()
    linkedinUrl: string;

    @ValidateNested()
    @Type(() => MessageDto)
    message: MessageDto;
}
