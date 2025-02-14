import { OrganizationLead } from "src/modules/lead-management/platform/entities/organizationLeads.entity";

export class UpdateOrganizationLeadDto{
    campaignId:number;
    leadId:number;
    organizationLeadUpdate:Partial<OrganizationLead>;
}

export class UpdateOrganizationLeadByIdDto{
    organizationLeadId:number;
    organizationLeadUpdate:Partial<OrganizationLead>;
}