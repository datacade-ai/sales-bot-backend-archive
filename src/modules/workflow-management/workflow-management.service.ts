import { Injectable } from '@nestjs/common';
import { WorkflowRepository } from './reposotories/workflow.repository';
import { WorkflowDto } from './dto/create-workflow.dto';

@Injectable()
export class WorkflowManagementService {
    constructor(
        private readonly workflowRepository: WorkflowRepository
    ) {}

    async processWorkflows(workflow:WorkflowDto){
        return this.workflowRepository.processWorkflows(workflow);
    }
}
