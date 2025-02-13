import { LeadResponse } from "../../lead-providers/dto/leads-response.dto";

export class LeadCreationDto extends LeadResponse{
    lastEnrichment: Date
    lastEmailValidation: Date
    lastPhoneValidation: Date
    organizationId: number
}
