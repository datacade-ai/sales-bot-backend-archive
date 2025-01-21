import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";
import { Lead } from "src/modules/lead-management/entities/leads.entity";

export class CreateScheduleMessageV2Dto {
    contentId: number;
    campaign: Campaign
    lead: Lead
}   