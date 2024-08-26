import { MailboxAccount } from "../entities/mailboxAccount.entity";

export enum EmailFormat {
    FULL = 'full',
    RAW = 'raw',
    MINIMAL = 'minimal',
    METADATA = 'metadata'
}

export interface IEmailSentResponse {
    threadId: string;
    mailboxAccount: MailboxAccount;
}

export interface IEmailServerAPI {
    setCredentials(mailboxAccountId: string): Promise<void>;
    sendEmail(to: string, subject: string, message: string, threadId?: string): Promise<IEmailSentResponse>;
    getThreads(threadId: string, format:EmailFormat ): Promise<any>;
}