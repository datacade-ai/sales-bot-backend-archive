import { IsNotEmpty,IsString,IsNumber, IsOptional } from "class-validator";
import {EmailSentRec} from "../entities/emailSentRec.entity";

export class EmailSentRecDto implements Partial<EmailSentRec>{

    @IsNotEmpty()
    @IsNumber()
    messageId: string;

    @IsNotEmpty()
    @IsString()
    threadId: string;

    @IsOptional()
    @IsString()
    s3Location?: string;
}