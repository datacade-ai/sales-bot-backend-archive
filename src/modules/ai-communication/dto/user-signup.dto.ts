export class UserSignupDto {
    organizationInfo: OrganizationInfoDto;
    personInfo: PersonInfoDto;
}

export class OrganizationInfoDto {
    name: string;
    domain: string;
    country: string;
    zipCode: string;
    description: string;
    linkedin: string;
    companySize: number;
    revenue: number | null;
    logoUrl: string;
}

export class PersonInfoDto {
    firstName: string;
    linkedinUrl: string;
    designation: string;
    phone: string | null;
    photoUrl: string | null;
}
