import { Lead } from "src/modules/lead-management/platform/entities/leads.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { LeadCreationContextDto } from "src/modules/campaign-v2/dto/lead-creation-context.dto";
import { RecipientCompany } from "src/modules/recipient-company/entities/recipientCompany.entity";

export class EventLeadHistoryDtoV2 {
    lead:Lead;
    response:LeadCreationContextDto;
    queryRunner:CustomQueryRunner;
    recipientCompany?:RecipientCompany;
}