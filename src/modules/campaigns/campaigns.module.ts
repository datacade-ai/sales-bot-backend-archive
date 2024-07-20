import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { CampaignController } from './campaigns.controller';
import { CampaignService } from './campaigns.service';
import { CampaignEmails } from './entities/campaignEmails.entity';
import { CampaignEnrichedLeads } from './entities/campaignEnrichedLeads.entity';
import { CampaignEmailProvider } from './campaignEmail.service';
import { CampaignEnrichedLeadsProvider } from './campaignEnrichedLeads.service';
import { CampaignEnrichmentController } from './campaignEnrichment.controller';

@Module({
    imports: [TypeOrmModule.forFeature([
        Campaign, 
        CampaignDetails, 
        CampaignSettings,
        CampaignEmails,
        CampaignEnrichedLeads
    ])],
    controllers: [CampaignController,CampaignEnrichmentController],
    providers: [CampaignService, CampaignEmailProvider,CampaignEnrichedLeadsProvider],
    exports: [CampaignEnrichedLeadsProvider]
})
export class CampaignModule { }

