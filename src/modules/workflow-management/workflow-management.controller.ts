import { Controller, Post, Body, UsePipes, ValidationPipe, Param, Get } from '@nestjs/common';
import { WorkflowManagementService } from './service/workflow-management.service';
import { WorkflowDto } from './dto/create-workflow.dto';
import { WorkflowOrganizationLeadService } from './service/workflow-organization-lead.service';
import { StartOrganizationLeadWorkflowDto } from './dto/start-organization-lead-workflow.dto';
import { WorkflowCampaignService } from './service/workflow-campaign.service';

@Controller('workflow-management')
export class WorkflowManagementController {
    constructor(
        private readonly workflowManagementService: WorkflowManagementService,
        private readonly workflowOrganizationLeadService:WorkflowOrganizationLeadService,
        private readonly workflowCampaignService:WorkflowCampaignService
    ) {}

    @Post('process')
    @UsePipes(new ValidationPipe({ transform: true,whitelist:true,forbidNonWhitelisted:true }))
    async processWorkflows(@Body() workflow:WorkflowDto){
        return this.workflowManagementService.processWorkflows(workflow);
    }

    @Post('organization-lead')
    @UsePipes(new ValidationPipe({ transform: true,whitelist:true,forbidNonWhitelisted:true }))
    async startWorkflowForOrganizationLead(@Body() startOrganizationLeadWorkflowDto:StartOrganizationLeadWorkflowDto){
        const { organizationLeadId, campaignId } = startOrganizationLeadWorkflowDto
        return this.workflowOrganizationLeadService.startWorkflowForOrganizationLead(organizationLeadId,campaignId);
    }

    @Get('campaign/:id')
    async getWorkflowByCampaignId(@Param('id') id:number){
        return this.workflowCampaignService.getWorkflowFromCampaignId(id)
    }
}
