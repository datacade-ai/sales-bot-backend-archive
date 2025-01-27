export class ResearchRequestDto {
    company_name: string;
    lead_name: string;
    lead_title: string;

    product_service: string;
    product_service_name: string;
    product_description: string;
    key_features: string[];
    pain_points: string[];
    proof_points: string[];
    context:{
        organizationLeadId:number
    }
}
