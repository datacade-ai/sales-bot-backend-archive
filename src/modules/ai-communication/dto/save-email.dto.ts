import { Type } from "class-transformer";
import { IsNotEmpty, IsNumber, ValidateNested } from "class-validator";
import { GenerateMessageDto } from "src/modules/generated-email-management/dto/create-generated-message.dto";
import { Lead } from "src/modules/lead-management/entities/leads.entity";

class SaveGeneratedMessageContext {
    @IsNotEmpty()
    @IsNumber()
    campaignId: number;

    @IsNotEmpty()
    lead: Lead;
}

export class SaveGeneratedMessageDto {
    @IsNotEmpty()
    @ValidateNested()
    @Type(() => GenerateMessageDto)
    generatedMessageDto: GenerateMessageDto;

    
    @IsNotEmpty()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    followups: any;

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => SaveGeneratedMessageContext)
    context: SaveGeneratedMessageContext;
}