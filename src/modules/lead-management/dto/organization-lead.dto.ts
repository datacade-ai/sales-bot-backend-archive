import { Organization } from "src/modules/organization/entities/organization.entity";
import { Lead } from "../entities/leads.entity";
import { RecipientCompany } from "src/modules/recipient-company/entities/recipientCompany.entity";
import { BaseEntity } from "src/entity-base/base.entity";

export class OrganizationLeadDto {
    organization: Organization;
    lead: Lead;
    recipientCompany: RecipientCompany;
    talkingPoints: Record<string, any>;
}