
export enum DiscardReason{
    INVALID_LEAD = "Invalid Lead",
    INVALID_COMPANY = "Invalid Company",
    INVALID_LEAD_AND_COMPANY = "Invalid Lead and Company"
}

export class RequestLeadDiscardDto {
    organizationLeadId:number;
    reasonForDiscard:DiscardReason;
}

export class RequestLeadUnDiscardDto {
    leadId:number;
}