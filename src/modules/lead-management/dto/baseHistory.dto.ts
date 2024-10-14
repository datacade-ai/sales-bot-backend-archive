import { Lead } from "../entities/leads.entity";

export class BaseHistoryDto {
    lead:Lead;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    history: Record<string, any>[];
}