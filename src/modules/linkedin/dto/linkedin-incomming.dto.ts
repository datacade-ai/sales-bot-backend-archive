import { IsArray, IsBoolean, IsString, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class MessageDto {
    @IsString()
    content: string;

    @IsBoolean()
    isIncoming: boolean;
}

export class ProcessLinkedinMessageDto {
    @IsString()
    uniqueId: string;
    
    @IsString()
    linkedinAccountId: string;

    @IsString()
    linkedinUrl: string;

    @ValidateNested()
    @Type(() => MessageDto)
    message: MessageDto;
}

export class ProcessLinkedinConnectionDto {
    @IsString()
    uniqueId: string;

    @IsArray()
    linkedinUrls: string[];
}