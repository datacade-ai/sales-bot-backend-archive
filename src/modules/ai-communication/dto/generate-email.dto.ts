import { IsNotEmpty, IsString } from "class-validator";
import { IsNumber } from "class-validator";
import { EmailInstructions } from "src/modules/campaign-v2/entities/campaign.enum";

export class GenerateEmailDto {
    instructions: EmailInstructions[];
    product_service_description: string;
    product_service: string;
    pain_point: string;
    key_feature: string;
    proof_point: string;

    @IsNumber()
    @IsNotEmpty()
    toneId: number;

    @IsNumber()
    @IsNotEmpty()
    personalityId: number;

    @IsNumber()
    @IsNotEmpty()
    languageId: number;
    
    @IsString()
    @IsNotEmpty()
    product_service_name: string;
}
