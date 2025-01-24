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
    messageId?: string;
}

export interface IEmailServerAPI {
    setCredentials?(mailboxAccountId: string): Promise<void>;
    sendEmail(to: string, subject: string, message: string, threadId?: string): Promise<IEmailSentResponse>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getThreads(threadId: string, format?:EmailFormat ): Promise<any>;
    watchLabel?(): Promise<{ historyId: string; expiration: string }>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    getHistoryByHistoryId?(historyId: string): Promise<Array<{threadId: string, from: string}>>;
}
