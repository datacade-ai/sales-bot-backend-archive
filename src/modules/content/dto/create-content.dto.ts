import { ContentType } from "../entities/content.entity";

export class CreateContentDto{
    subject?:string;
    body:string;
    type:ContentType;
    order:number;
    organizationLeadId:number;
}