import { Lead } from "src/modules/lead-management/platform/entities/leads.entity";

export class LeadNotificationDto {
    campaignId:number;
    type:string;
    message:string;
    lead:Lead;
    generatedMesssage?:string;
}