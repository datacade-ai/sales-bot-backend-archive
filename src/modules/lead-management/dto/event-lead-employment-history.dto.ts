import { Lead } from "../entities/leads.entity";
import { MainResponseDto } from "../../campaign-v2/dto/response/mainResponse.dto";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { RecipientCompany } from "../../recipient-company/entities/recipientCompany.entity";

export class EventLeadHistoryDto {
    lead:Lead;
    response:MainResponseDto;
    queryRunner:CustomQueryRunner;
    recipientCompany?:RecipientCompany;
    personaId:number;
}