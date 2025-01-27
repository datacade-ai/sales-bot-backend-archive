import { Type } from "class-transformer";
import { IsNotEmpty,IsString, ValidateNested } from "class-validator";
import { MailboxAccount } from "../../entities/mailboxAccount.entity";

export class EmailThreadDto {

    @IsNotEmpty()
    @IsString()
    threadId: string;

    @ValidateNested()
    @Type(()=>MailboxAccount)
    mailboxAccount: MailboxAccount;

    @IsNotEmpty()
    @IsString()
    sentTo: string;
}