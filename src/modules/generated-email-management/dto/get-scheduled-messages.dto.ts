export class GetScheduledMessagesDto {
    messageId: number;
    allowSendingFrom: string;
    allowSendingTo: string;
    email: string;
    organizationId: number;
    body: string;
    subject: string;
    country: string;
    state: string;
    city: string;
}