export class ResearchParamsDto {
    companyName: string;
    companyDomain: string;
    companyDescription: string;
    leadName: string;
    leadTitle: string;
    productName: string;
    productDescription: string;
    productServiceName: string;
    keyFeatures: string[];
    companyWebsite?: string;
    context:{
        organizationLeadId:number
    }
}