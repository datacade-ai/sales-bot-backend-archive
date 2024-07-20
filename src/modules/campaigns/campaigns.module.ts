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


@Module({
    imports: [TypeOrmModule.forFeature([Campaign, CampaignDetails, CampaignSettings, CampaignEmail, CampaignEmailLead])],
    controllers: [CampaignController,CampaignEnrichmentController],
    providers: [CampaignService],
})
export class CampaignModule { }


