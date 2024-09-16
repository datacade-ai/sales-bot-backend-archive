import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";

export class RequestUpdateFollowupDto {
    @IsNumber()
    followupId: number;

    @IsString()
    @IsOptional()
    body?: string;
    
    @IsString()
    @IsOptional()
    subject?: string;
}

export class RequestUpdateMessageDto {
    
    @IsNumber()
    generatedMessageId: number;

    @IsString()
    @IsOptional()
    body?: string;
    
    @IsString()
    @IsOptional()
    subject?: string;

    @IsBoolean()
    @IsOptional()
    isEdited?: boolean;

    @IsArray()
    @ValidateNested()
    @Type(() => RequestUpdateFollowupDto)
    followups:RequestUpdateFollowupDto[];
}
