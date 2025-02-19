export class RecipientCompanyDto {
  companyName: string;
  companyLogoURL: string;
  domain: string;
}

export class LeadCommunicationDto {
  id: number;
  type: string;
  classificationType: string;
  createdAt: Date;
  isIncoming: boolean;
  body: string;
}

export class LeadDetailsDto {
  oid: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  talkingPoints: Record<string, any>;
  isDiscarded: boolean;
  campaignId: number;
  id: number;
  firstName: string;
  lastName: string;
  linkedinURL: string | null;
  title: string;
  photoURL: string;
  email: string;
  state: string | null;
  city: string;
  country: string;
  domain: string;
  communicationHistory: LeadCommunicationDto[];
  recipientCompany: RecipientCompanyDto;
}