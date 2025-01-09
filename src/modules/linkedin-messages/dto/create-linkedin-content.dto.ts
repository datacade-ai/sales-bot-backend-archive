import { LinkedinTypes } from "../entities/linkedin-content.entity";

export class CreateLinkedinContentDto {
    type: LinkedinTypes;
    body: string;
    userOrganizationId: number;
    organizationLeadId: number;
    order?: number;
    subject?: string;
    version?: number;
    parentMessageId?: number;
}
