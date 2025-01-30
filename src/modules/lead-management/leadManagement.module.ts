import { forwardRef, Module } from '@nestjs/common';
import { LeadListenerService } from './leadListner.service';
import { OrganizationModule } from '../organization/organization.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lead } from './entities/leads.entity';
import { LeadEmploymentHistory } from './entities/leadEmploymentHistory.entity';
import { LeadEducationHistory } from './entities/leadEducationHistory.entity';
import { LeadContactHistory } from './entities/leadContactHistory.entity';
import { OrganizationLead } from './entities/organizationLeads.entity';
import { LeadManagementService } from './leadManagement.service';
import { LeadManagementController } from './leadManagement.controller';
import { LeadCommunication } from './entities/leadCommunication.entity';
// import { GeneratedEmailManagementModule } from '../generated-email-management/generatedMessageManagement.module';
import { CampaignV2Module } from '../campaign-v2/campaigns.module';
import { LeadRepository } from './services/lead.repository';
import { OrganizationLeadRepository } from './services/organization-lead.dto';
import { LeadTransaction } from './leadTransaction';
import { ContentModule } from '../content/content.module';
import { CommunicationModule } from '../communication/communication.module';

@Module({
    imports: [
        OrganizationModule,
        TypeOrmModule.forFeature([
            Lead,
            LeadEmploymentHistory,
            LeadEducationHistory,
            LeadContactHistory,
            OrganizationLead,
            LeadCommunication
        ]),
        ContentModule,
        forwardRef(()=>CampaignV2Module),
        CommunicationModule
    ],
    controllers: [LeadManagementController],
    providers: [
        LeadListenerService,
        LeadManagementService,
        LeadRepository,
        OrganizationLeadRepository,
        LeadTransaction
    ],
    exports: [LeadListenerService,LeadManagementService],
})
export class LeadManagementModule {}
