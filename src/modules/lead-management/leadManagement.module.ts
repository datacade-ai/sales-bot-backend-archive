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
import { OceanService } from './lead-providers/ocean.service';
import { LeadsService } from './lead-providers/leads.service';
import { EmailFindersService } from './contact-finders/email-finders.service';
import { LeadFinderService } from './lead-finder.service';
import { RedisConfigModule } from '../redis/redis.module';
import { LeadDocument, Leads } from './lead-datastore/schemas/leads.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { LeadsStorageService } from './lead-datastore/services/leads-storage.service';
import { LeadTransactionService } from './lead-transaction.service';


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
        MongooseModule.forFeature([{name: LeadDocument.name, schema: Leads}]),
        forwardRef(()=>CampaignV2Module),
        RedisConfigModule,
        CampaignV2Module
    ],

    controllers: [LeadManagementController],
    providers: [
        LeadListenerService,
        LeadManagementService,
        LeadRepository,
        OrganizationLeadRepository,
        LeadTransaction,
        OceanService,
        LeadsService,
        EmailFindersService,
        LeadFinderService,
        LeadsStorageService,
        LeadTransactionService
    ],
    exports: [LeadListenerService,LeadManagementService],

})

export class LeadManagementModule {}
