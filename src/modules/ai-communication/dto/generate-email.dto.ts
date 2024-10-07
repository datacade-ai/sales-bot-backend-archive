import { IsNotEmpty, IsString } from "class-validator";

export class GenerateEmailDto {
    name: string;
    instruction: string;
    save_checkpoint: boolean = false;
    campaignId: number;
}