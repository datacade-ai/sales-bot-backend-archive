

export interface EmailServerAPI {
    setCredentials(email: string): Promise<void>;
    createDraft(userEmail: string, subject: string, message: string): Promise<any>;
    sendEmail(userEmail: string, subject: string, message: string): Promise<any>;
    readEmails(): Promise<any[]>;
}