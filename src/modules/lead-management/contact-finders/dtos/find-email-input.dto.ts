
export class CustomData {
  campaignId: string;
  referenceId: string;
  organizationId:string;
}

export enum EnrichmentType {
    EMAIL = "REDACTED",
    PHONE = "REDACTED"
}

export class FindEmailInputDto {
  firstname: string;

  lastname: string;

  domain: string;

  company_name?: string;

  linkedin_url?: string;

  enrich_fields: EnrichmentType[];

  custom: CustomData;
}

export class FindEmailRequestDto {
    name: string;
    webhook_url: string;
    datas: FindEmailInputDto[];
}
