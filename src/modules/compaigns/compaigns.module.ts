import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from './entities/compaigns.entity';
import { CampaignDetails } from './entities/compaignsDetails.entity';
import { CampaignSettings } from './entities/compaignSetting.entity';
import { CampaignController } from './compaigns.controller';
import { CampaignService } from './compaigns.service';

@Module({
    imports: [TypeOrmModule.forFeature([Campaign, CampaignDetails, CampaignSettings])],
    controllers: [CampaignController],
    providers: [CampaignService],
})
export class CampaignModule {}

