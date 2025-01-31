import { forwardRef, Module } from '@nestjs/common';
import { CampaignAIController } from './campaignAI.controller';
import { CampaignController } from './campaigns.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { SearchParameters } from './entities/campaignsSearchParams.entity';
import { CampaignsV2Service } from './campaignsv2.service';
import { Persona } from './entities/personas.entity';
import { CampaignListenerService } from './listners/campagin.listner';
import { CampaignMailbox } from './entities/campaign-mailbox.entity';
import { MailModule } from '../mail/mail.module';
import { LinkedinModule } from '../linkedin/linkedin.module';

@Module({
    providers: [
        // LeadTransaction,
        CampaignsV2Service,
        CampaignListenerService
    ],
    controllers: [
        CampaignAIController,
        CampaignController,
    ],
    imports: [
        TypeOrmModule.forFeature([
            Campaign,
            CampaignDetails,
            CampaignSettings,
            SearchParameters,
            Persona,
            CampaignMailbox
        ]),
        forwardRef(()=>MailModule),
        LinkedinModule
    ],
    exports: [ CampaignsV2Service ],
})
export class CampaignV2Module {}
