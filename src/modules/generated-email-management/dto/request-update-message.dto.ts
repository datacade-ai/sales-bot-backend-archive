import { IsBoolean, IsNumber, IsString } from "class-validator";

export class RequestUpdateMessageDto {
    
    @IsNumber()
    generatedMessageId: number;

    @IsString()
    body?: string;
    
    @IsString()
    subject?: string;

    @IsBoolean()
    isEdited?: boolean;
}