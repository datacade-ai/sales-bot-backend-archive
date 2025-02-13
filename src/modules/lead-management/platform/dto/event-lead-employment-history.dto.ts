import { Lead } from "src/modules/lead-management/platform/entities/leads.entity";
import { MainResponseDto } from "REDACTED.dto";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { RecipientCompany } from "src/modules/recipient-company/entities/recipientCompany.entity";

export class EventLeadHistoryDto {
    lead:Lead;
    response:MainResponseDto;
    queryRunner:CustomQueryRunner;
    recipientCompany?:RecipientCompany;
    personaId:number;
}