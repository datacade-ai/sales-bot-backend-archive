import { LeadCreationDto } from "../lead-creation.dto";
import { LeadCreationContextDto } from "../lead-creation-context.dto";
import { Type } from "class-transformer";
import { ValidateNested } from "class-validator";

export class LeadCreationRequestDto {
    @ValidateNested()
    @Type(() => LeadCreationContextDto)
    context:LeadCreationContextDto;

    @ValidateNested()
    @Type(() => LeadCreationDto)    
    lead:LeadCreationDto;
}