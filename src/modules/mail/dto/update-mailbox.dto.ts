import { MailboxAccount } from "../entities/mailboxAccount.entity";

export class UpdateMailboxDto {
    id: number;
    mailboxAccountUpdate: Partial<MailboxAccount>          
}