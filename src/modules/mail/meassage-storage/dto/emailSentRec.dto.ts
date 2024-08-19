import { IsNotEmpty,IsString,IsNumber, IsOptional } from "class-validator";

export class EmailSentRecDto {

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