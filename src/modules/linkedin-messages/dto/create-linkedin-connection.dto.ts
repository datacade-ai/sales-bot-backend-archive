
export class CreateLinkedinConnectionDto {
    linkedinAccountId: number;
    organizationLeadId: number;
    campaignId: number;
}

export class ProcessLinkedinConnectionDto {
    uniqueId: string;
    linkedinUrl: string;
}
