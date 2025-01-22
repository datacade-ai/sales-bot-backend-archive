import { ContentType } from "src/modules/content/entities/content.entity";

class BaseCommunicationDto {
    body: string;
    type: ContentType;
    isIncoming: boolean;
    subject?: string;
}

export class CreateCommunicationDto extends BaseCommunicationDto {
    organizationLeadId: number;
    metadata: EmailMetadataDto | LinkedinMetadataDto;
}

export class CreateIncomingEmailCommunicationDto extends BaseCommunicationDto {
    metadata: BaseEmailMetadataDto;
    incomingMailFrom: string;
    incomingMailTo: string;
}

export class BaseEmailMetadataDto {
    messageId: string;
    threadId: string;
}

export class EmailMetadataDto extends BaseEmailMetadataDto {
    mailboxId: number;
}

export class LinkedinMetadataDto {
    messageId: string;
    linkedinAccountId: number;
}

