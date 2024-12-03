import { IsNotEmpty,IsString,IsNumber, IsOptional, IsBoolean } from "class-validator";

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

    @IsOptional()
    @IsString()
    body: string;

    @IsNotEmpty()
    @IsBoolean()
    isIncoming: boolean;

    @IsOptional()
    @IsString()
    subject?: string;

    @IsOptional()
    @IsString()
    generatedMessageId?: number;
}
