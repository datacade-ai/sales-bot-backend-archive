import { forwardRef, Module } from '@nestjs/common';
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
import { UserOrganizationService } from '../roles/userOrganization.service';
import { UserOrganization } from '../roles/entities/userOrganization.entity';
import { OrganizationModule } from '../organization/organization.module';
import { UsersModule } from '../home/redacted';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            UserOrganization,
            Campaign, 
            CampaignDetails, 
            CampaignSettings, 
            CampaignEmail, 
            CampaignEmailLead
        ]),
        forwardRef(() => OrganizationModule),
        forwardRef(() => UsersModule),
    ],
    controllers: [CampaignController,CampaignEnrichmentController],
    providers: [CampaignService,CampaignEnrichedLeadsProvider,CampaignEmailProvider,UserOrganizationService],
    exports: [CampaignEnrichedLeadsProvider,CampaignEmailProvider,UserOrganizationService]
})
export class CampaignModule { }


