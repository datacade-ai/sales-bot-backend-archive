import { IsBoolean, IsNumber, IsString } from "class-validator";


export class RequestCreateFollowupDto {
    @IsNumber()
    generatedMessageId?: number;
    
    @IsString()
    body: string;
    
    @IsNumber()
    order: number;
}