import { ContentType } from "src/modules/content/entities/content.entity";

export class OrganizationLeadInboxDto {
    organizationLeadId:number;
    type:ContentType;
    lastCommunicationClassification:string;
    photoURL:string;
    name:string;
    lastContactedAt:Date;
    isRead:boolean;
}