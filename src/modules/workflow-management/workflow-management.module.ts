import { Module } from '@nestjs/common';
import { WorkflowManagementController } from './workflow-management.controller';
import { WorkflowManagementService } from './workflow-management.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Workflow } from './entities/workflow.entity';
import { WorkflowRepository } from './reposotories/workflow.repository';

@Module({
  imports:[TypeOrmModule.forFeature([Workflow])],
  controllers: [WorkflowManagementController],
  providers: [WorkflowManagementService,WorkflowRepository],
})
export class WorkflowManagementModule {}
