import { OrganizationLead } from "../entities/organizationLeads.entity";

export class UpdateOrganizationLeadDto{
    campaignId:number;
    leadId:number;
    organizationLeadUpdate:Partial<OrganizationLead>;
}

export class UpdateOrganizationLeadByIdDto{
    organizationLeadId:number;
    organizationLeadUpdate:Partial<OrganizationLead>;
}