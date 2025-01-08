
export class CreateLinkedinConnectionDto {
    linkedinAccountId: number;
    organizationLeadId: number;
    campaignId: number;
}

export class ProcessSingleLinkedinConnectionDto {
    uniqueId: string;
    linkedinUrl: string;
}

export class ProcessLinkedinConnectionDto {
    uniqueId: string;
    linkedinUrls: string[];
}