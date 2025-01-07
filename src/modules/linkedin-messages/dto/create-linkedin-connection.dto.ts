
export class CreateLinkedinConnectionDto {
    linkedinAccountId: number;
    organizationLeadId: number;
    campaignId: number;
}

export class ProcessLinkedinConnectionDto {
    linkedinAccountId: number;
    linkedinUrl: string;
}
