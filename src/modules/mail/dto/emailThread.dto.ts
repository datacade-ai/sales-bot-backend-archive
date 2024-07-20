import { IsNotEmpty,IsOptional,IsString } from "class-validator";
import {EmailThreads} from "../entities/emailThread.entity";

export class EmailThreadDto implements Partial<EmailThreads>{

    @IsNotEmpty()
    @IsString()
    threadId: string;

    @IsNotEmpty()
    @IsString()
    mailboxAccountId: number;

    @IsOptional()
    @IsString()
    campaignEmailId?: number;
}