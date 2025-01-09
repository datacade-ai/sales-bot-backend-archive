import { Module } from '@nestjs/common';
import { WorkflowManagementController } from './workflow-management.controller';
import { WorkflowManagementService } from './workflow-management.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Workflow } from './entities/workflow.entity';
import { WorkflowRepository } from './reposotories/workflow.repository';
import { WorkflowCampaignRepository } from './reposotories/workflow-campaign.repository';
import { WorkflowCampaignService } from './workflow-campaign.service';
import { WorkflowCampaign } from './entities/workflow-campaign.entity';

@Module({
  imports:[TypeOrmModule.forFeature([Workflow,WorkflowCampaign])],
  controllers: [WorkflowManagementController],
  providers: [
    WorkflowManagementService,
    WorkflowRepository,
    WorkflowCampaignRepository,
    WorkflowCampaignService
  ],
})
export class WorkflowManagementModule {}
  