import { ClassificationType } from "src/modules/content/enums/classfication-type.enum";
import { ContentType } from "src/modules/content/entities/content.entity";

export class CommunicationGetDto {
    isIncoming:boolean;
    type:ContentType;
    body:string;
    subject:string;
    classificationType:ClassificationType;
    mailbox?:string;
    linkedInAccountName?:string;
}