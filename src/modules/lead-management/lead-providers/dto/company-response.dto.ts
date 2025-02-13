export class CompanyResponse {
    domain: string;
    countries: string[];
    primaryCountry: string;
    companySize: string;
    industryCategories: string[];
    industries: string[];
    keywords: string[];
    employeeCountOcean: number;
    employeeCountLinkedin: number;
    yearFounded: number;
    description: string;
    logo: string;
    technologies: string[];
    technologyCategories: string[];
    linkedinUrl: string;
    name: string;
    locations: {
        primary: boolean;
        latitude: number;
        longitude: number;
        country: string;
        locality: string;
        region: string;
        state: string;
        regionCode: string;
    }[];
    departmentSizes: {
        department: string;
        size: number;
    }[];
    rootUrl: string;
    medias: {
        linkedin?: {
            url: string;
            handle: string;
            name: string;
        };
    };
}
