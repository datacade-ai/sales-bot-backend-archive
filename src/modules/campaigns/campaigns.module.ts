import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { CampaignController } from './campaigns.controller';
import { CampaignService } from './campaigns.service';

@Module({
    imports: [TypeOrmModule.forFeature([Campaign, CampaignDetails, CampaignSettings])],
    controllers: [CampaignController],
    providers: [CampaignService],
})
export class CampaignModule {}

