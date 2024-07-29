

export interface EmailServerAPI {
    accessToken: string;
    refreshToken: string;
    
    getThreads(threadId: string);
    setCredentials(mailboxAccountId: string);
}