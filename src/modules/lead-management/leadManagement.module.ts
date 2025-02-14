import { forwardRef, Module } from '@nestjs/common';
import { LeadListenerService } from './platform/service/leadListner.service';
import { OrganizationModule } from '../organization/organization.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lead } from './platform/entities/leads.entity';
import { LeadEmploymentHistory } from './platform/entities/leadEmploymentHistory.entity';
import { LeadEducationHistory } from './platform/entities/leadEducationHistory.entity';
import { LeadContactHistory } from './platform/entities/leadContactHistory.entity';
import { OrganizationLead } from './platform/entities/organizationLeads.entity';
import { LeadManagementService } from './platform/service/leadManagement.service';
import { LeadManagementController } from './platform/controller/leadManagement.controller';
import { LeadCommunication } from './platform/entities/leadCommunication.entity';
import { CampaignV2Module } from '../campaign-v2/campaigns.module';
import { LeadRepository } from './platform/repository/lead.repository';
import { OrganizationLeadRepository } from './platform/repository/organization-lead.repository';
import { LeadTransaction } from './platform/service/leadTransaction';
import { OceanService } from './lead-providers/service/ocean.service';
import { LeadsService } from './lead-providers/service/leads.service';
import { LeadFinderService } from './platform/service/lead-finder.service';
import { RedisConfigModule } from '../redis/redis.module';
import { LeadDocument, Leads } from './lead-datastore/schemas/leads.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { LeadsStorageService } from './lead-datastore/services/leads-storage.service';
import { LeadTransactionService } from './platform/service/lead-transaction.service';
import { EmailFindersService } from './contact-finders/service/email-finders.service';
import { CompanyStorageService } from './lead-datastore/services/company-storage.service';
import { CompanyDocument,Company } from './lead-datastore/schemas/company.schema';
import { LlmModule } from '../LLM/llm.module';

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
        MongooseModule.forFeature([
            {name: LeadDocument.name, schema: Leads},
            {name: CompanyDocument.name, schema: Company}
        ]),
        forwardRef(()=>CampaignV2Module),
        RedisConfigModule,
        CampaignV2Module,
        LlmModule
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
        CompanyStorageService,
        LeadTransactionService
    ],
    exports: [LeadListenerService,LeadManagementService],

})

export class LeadManagementModule {}
