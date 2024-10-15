import { EmailInstructions } from "src/modules/campaign-v2/entities/campaign.enum";

export class GenerateEmailDto {
    name: string;
    instructions: EmailInstructions[];
    saveCheckpoint: boolean = false;
    campaignId: number;
    product_service_description: string;
    product_service: string;
    pain_point: string;
    key_feature: string;
    proof_point: string;
}