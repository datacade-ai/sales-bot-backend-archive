import { IsNumber, IsString } from "class-validator";

export class RequestCreateFollowupDto {
    @IsNumber()
    generatedMessageId?: number;
    
    @IsString()
    body: string;

    @IsString()
    subject: string;

    @IsNumber()
    order: number;
}