import { IsNotEmpty,IsNumber,IsOptional,IsString } from "class-validator";
import {EmailThreads} from "../entities/emailThread.entity";

export class EmailThreadDto implements Partial<EmailThreads>{

    @IsNotEmpty()
    @IsString()
    threadId: string;

    @IsNotEmpty()
    @IsNumber()
    mailboxAccountId: number;

    @IsOptional()
    @IsNumber()
    campaignEmailId?: number;

    @IsNotEmpty()
    @IsString()
    sentTo: string;
}