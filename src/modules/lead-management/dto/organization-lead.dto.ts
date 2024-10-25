import { Organizations } from "src/modules/organization/entities/organization.entity";
import { Lead } from "../entities/leads.entity";
import { RecipientCompany } from "src/modules/recipient-company/entities/recipientCompany.entity"
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

export class OrganizationLeadDto {
    organization: Organizations;
    lead: Lead;
    recipientCompany: RecipientCompany;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    talkingPoints: Record<string, any>;
    campaignId:number;
    personaId:number;
    baseColumn?:BaseEmbeddedEntity
}