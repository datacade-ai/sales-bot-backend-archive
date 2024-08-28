import { IsBoolean, IsNumber, IsString } from "class-validator";


export class RequestCreateFollowupDto {
    @IsNumber()
    generatedMessageId: number;
    
    @IsString()
    body: string;

    @IsString()
    subject: string;

    @IsBoolean()
    isFirstFollowup: boolean;
}