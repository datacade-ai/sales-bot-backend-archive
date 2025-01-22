import { NodeType } from "src/modules/workflow-management/dto/create-workflow.dto";

export class OrganizationLeadInboxDto {
    organizationLeadId:number;
    type:NodeType;
    lastCommunicationClassification:string;
    photoURL:string;
    name:string;
    lastContactedAt:Date;
    isRead:boolean;
}