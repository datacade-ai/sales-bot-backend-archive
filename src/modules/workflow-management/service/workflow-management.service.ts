import { Injectable } from '@nestjs/common';
import { WorkflowRepository } from '../reposotories/workflow.repository';
import { WorkflowDto } from '../dto/create-workflow.dto';

@Injectable()
export class WorkflowManagementService {
    constructor(
        private readonly workflowRepository: WorkflowRepository,
    ) {}

    async processWorkflows(workflow:WorkflowDto){
        return this.workflowRepository.processWorkflows(workflow);
    }

    async getWorkflowById(id:number){
        return this.workflowRepository.getWorkflowById(id)
    }

    async getWorkflowByUniqueId(uniqueId:string){
        return this.workflowRepository.getWorkflowByUniqueId(uniqueId)
    }
}
