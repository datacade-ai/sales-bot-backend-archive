import { BaseEntity } from "src/entity-base/base.entity";
import { Lead } from "../entities/leads.entity";

export class BaseHistoryDto {
    lead:Lead;
    history: Record<string, any>[];
}