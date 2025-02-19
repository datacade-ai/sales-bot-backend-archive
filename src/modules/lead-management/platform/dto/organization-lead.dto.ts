import { Organizations } from "src/modules/organization/entities/organization.entity";
import { Lead } from "src/modules/lead-management/platform/entities/leads.entity";
import { RecipientCompany } from "src/modules/recipient-company/entities/recipientCompany.entity"
import { LeadStatus } from "../enum/lead-status.enum";

export class OrganizationLeadDto {
    organization: Organizations;
    lead: Lead;
    recipientCompany: RecipientCompany;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    talkingPoints: Record<string, any>;
    campaignId:number;
    userOrganizationId:number;
    leadStatus:LeadStatus;
}