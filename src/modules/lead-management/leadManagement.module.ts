import { Module } from '@nestjs/common';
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
    ],
    controllers: [LeadManagementController],
    providers: [LeadListenerService,LeadManagementService],
    exports: [LeadListenerService,LeadManagementService],
})
export class LeadManagementModule {}
