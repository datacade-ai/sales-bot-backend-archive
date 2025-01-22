import { ClassificationType } from "src/modules/content/enums/classfication-type.enum";
import { NodeType } from "src/modules/workflow-management/dto/create-workflow.dto";

export class CommunicationGetDto {
    isIncoming:boolean;
    type:NodeType;
    body:string;
    subject:string;
    classificationType:ClassificationType;
    mailbox?:string;
    linkedInAccountName?:string;
}