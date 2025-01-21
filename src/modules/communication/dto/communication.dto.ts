import { NodeType } from "src/modules/workflow-management/dto/create-workflow.dto";

class BaseCommunicationDto {
    body: string;
    type: NodeType;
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

