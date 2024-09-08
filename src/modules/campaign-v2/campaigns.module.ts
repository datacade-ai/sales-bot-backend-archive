import { forwardRef, Module } from '@nestjs/common';
import { CampaignAIController } from './campaignAI.controller';
import { CampaignController } from './campaigns.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { SearchParameters } from './entities/campaignsSearchParams.entity';
import { LeadTransaction } from './lead-transaction/leadTransaction';
import { LeadManagementModule } from '../lead-management/leadManagement.module';
import { CampaignsService } from './campaigns.service';
import { GeneratedEmailManagementModule } from '../generated-email-management/generatedMessageManagement.module';

@Module({
    providers: [CampaignsService, LeadTransaction],
    controllers: [
        CampaignAIController,
        CampaignController,
    ],
    imports: [
        TypeOrmModule.forFeature([Campaign,CampaignDetails,CampaignSettings,SearchParameters]),
        LeadManagementModule,
        forwardRef(()=>GeneratedEmailManagementModule)
    ],
    exports: [CampaignsService],
})
export class CampaignV2Module {}
