export type EmailStatus = 'VALID' | 'CATCH_ALL' | 'INVALID';

export class FindEmailOutput {
    email?: string;
    status?: EmailStatus;
    info?: Record<string, string>;
}
