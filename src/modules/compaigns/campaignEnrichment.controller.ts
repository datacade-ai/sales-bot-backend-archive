import { Body, Controller,Inject,Post } from "@nestjs/common";
import { CampaignEnrichedLeadsProvider } from "./campaignEnrichedLeads.service";
import { CampaignEmailProvider } from "./campaignEmail.service";
import { CreateCampaignEnrichLeadsDto } from "./dto/createCampaignEnrichLeads.dto";
import { CreateCampaignEmailDto } from "./dto/createCampaignEmail.dto";

@Controller('campaigns-enrichment')
export class CampaignEnrichmentController {
    constructor(
        @Inject(CampaignEnrichedLeadsProvider)
        private readonly campaignEnrichedLeadsProvider: CampaignEnrichedLeadsProvider,

        @Inject(CampaignEmailProvider)
        private readonly campaignEmailProvider: CampaignEmailProvider
    ) {}

    @Post("create-campaign-email")
    async createCampaignEmail(@Body() data:CreateCampaignEmailDto): Promise<any> {
        return await this.campaignEmailProvider.create(data);
    }

    @Post("create-campaign-enriched-lead")
    async createCampaignEnrichedLead(@Body() data: CreateCampaignEnrichLeadsDto): Promise<any> {
        return await this.campaignEnrichedLeadsProvider.create(data);
    }
}