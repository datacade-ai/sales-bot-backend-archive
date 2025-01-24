import { MailboxAccount } from "../../entities/mailboxAccount.entity";

export class EmailSentResponse {
    threadId: string;
    mailboxAccount: MailboxAccount;
    messageId?: string;
}