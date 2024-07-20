import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { CampaignController } from './campaigns.controller';
import { CampaignService } from './campaigns.service';
import { CampaignEmail } from './entities/campaignEmail.entity';
import { CampaignEmailLead } from './entities/campaignEmailLead.entity';
import { CampaignEnrichmentController } from './campaignEnrichment.controller';
import { CampaignEnrichedLeadsProvider } from './campaignEnrichedLeads.service';
import { CampaignEmailProvider } from './campaignEmail.service';


@Module({
    imports: [TypeOrmModule.forFeature([Campaign, CampaignDetails, CampaignSettings, CampaignEmail, CampaignEmailLead])],
    controllers: [CampaignController,CampaignEnrichmentController],
    providers: [CampaignService,CampaignEnrichedLeadsProvider,CampaignEmailProvider],
    exports: [CampaignEnrichedLeadsProvider,CampaignEmailProvider]
})
export class CampaignModule { }


