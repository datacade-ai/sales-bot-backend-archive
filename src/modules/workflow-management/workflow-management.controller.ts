import { Controller, Post, Body, UsePipes, ValidationPipe } from '@nestjs/common';
import { WorkflowManagementService } from './workflow-management.service';
import { WorkflowDto } from './dto/create-workflow.dto';

@Controller('workflow-management')
export class WorkflowManagementController {
    constructor(private readonly workflowManagementService: WorkflowManagementService) {}

    @Post('process')
    @UsePipes(new ValidationPipe({ transform: true,whitelist:true,forbidNonWhitelisted:true }))
    async processWorkflows(@Body() workflow:WorkflowDto){
        return this.workflowManagementService.processWorkflows(workflow);
    }
}
