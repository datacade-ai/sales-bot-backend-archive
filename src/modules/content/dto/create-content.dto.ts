import { ContentStatus, ContentType } from "../entities/content.entity";

export class CreateContentDto{
    subject?:string;
    body:string;
    type:ContentType;
    order:number;
    organizationLeadId:number;
    baseColumn?:{userOrganizationId:number};
    status?:ContentStatus
}