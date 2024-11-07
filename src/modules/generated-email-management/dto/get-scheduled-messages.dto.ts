export class GetScheduledMessagesDto {
    subject: string;
    messageId: number;
    lead: LeadDto
}

class LeadDto {
    id: number;
    firstName: string;
    lastName: string;
    photoURL: string;
    email: string;
}