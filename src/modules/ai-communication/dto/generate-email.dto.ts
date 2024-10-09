import { IsNotEmpty, IsString } from "class-validator";
import { EmailInstructions } from "src/modules/campaign-v2/entities/campaign.enum";

export class GenerateEmailDto {
    name: string;
    instructions: EmailInstructions[];
    saveCheckpoint: boolean = false;
    campaignId: number;
}