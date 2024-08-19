import { Type } from "class-transformer";
import { IsNotEmpty,IsNumber,IsOptional,IsString, ValidateNested } from "class-validator";
import { GenerateMessage } from "src/modules/generated-email-management/entities/generateMessage.entity";
import { MailboxAccount } from "../../entities/mailboxAccount.entity";

export class EmailThreadDto {

    @Type(() => GenerateMessage)
    @ValidateNested()
    generatedMessage?:GenerateMessage;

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