import { Lead } from "../entities/leads.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { RecipientCompany } from "../../recipient-company/entities/recipientCompany.entity";
import { LeadCreationContextDto } from "src/modules/campaign-v2/dto/lead-creation-context.dto";

export class EventLeadHistoryDtoV2 {
    lead:Lead;
    response:LeadCreationContextDto;
    queryRunner:CustomQueryRunner;
    recipientCompany?:RecipientCompany;
    personaId:number;
}