import { IsNumber, IsString } from "class-validator";

export class RequestUpdateMessageDto {
    
    @IsNumber()
    id: number;

    @IsString()
    body?: string;
    
    @IsString()
    subject?: string;
}