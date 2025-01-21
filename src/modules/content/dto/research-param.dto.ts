export class ResearchParamsDto {
    companyName: string;
    companyDomain: string;
    companyDescription: string;
    leadName: string;
    leadTitle: string;
    productName: string;
    productService: string;
    productDescription: string;
    productServiceName: string;
    keyFeatures: string[];
    painPoints: string[];
    proofPoints: string[];
    companyWebsite?: string;
    context:{
        organizationLeadId:number
    }
}