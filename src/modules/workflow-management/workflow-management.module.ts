import { Module } from '@nestjs/common';
import { WorkflowManagementController } from './workflow-management.controller';
import { WorkflowManagementService } from './service/workflow-management.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Workflow } from './entities/workflow.entity';
import { WorkflowRepository } from './reposotories/workflow.repository';
import { WorkflowCampaignRepository } from './reposotories/workflow-campaign.repository';
import { WorkflowCampaignService } from './service/workflow-campaign.service';
import { WorkflowCampaign } from './entities/workflow-campaign.entity';
import { OrganizationLeadWorkflow } from './entities/organization-lead-workflow.entity';
import { WorkflowOrganizationLeadService } from './service/workflow-organization-lead.service';
import { WorkflowOrganizationLeadRepository } from './reposotories/workflow-organization-lead.repository';
import { ContentModule } from '../content/content.module';
// import { GeneratedEmailManagementModule } from 'src/modules/generated-email-management/generatedMessageManagement.module';

@Module({
  imports:[TypeOrmModule.forFeature([
    Workflow,
    WorkflowCampaign,
    OrganizationLeadWorkflow
  ]),
  ContentModule
  ],
  controllers: [  WorkflowManagementController],
  providers: [
    WorkflowManagementService,
    WorkflowRepository,
    WorkflowCampaignRepository,
    WorkflowCampaignService,
    WorkflowOrganizationLeadService,
    WorkflowOrganizationLeadRepository,
  ],
})
export class WorkflowManagementModule {}
