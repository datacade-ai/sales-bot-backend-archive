import { BadRequestException, Injectable } from "@nestjs/common";
import { WorkflowCampaignService } from "./workflow-campaign.service";
import { OrganizationLeadWorkflowStatus } from "../enum/workflow-node-status.enum";
import { OrganizationLeadWorkflow } from "../entities/organization-lead-workflow.entity";
import { WorkflowOrganizationLeadRepository } from "../reposotories/workflow-organization-lead.repository";
import { Cron, CronExpression } from "@nestjs/schedule";
import { TreeEdge } from "../enum/tree-edege.dto";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { getEventForNodeType } from "../dto/create-workflow.dto";
import { EmailStatus } from "src/modules/generated-email-management/dto/statuses.enum";
import { GeneratedMessageService } from "src/modules/generated-email-management/generatedMessage.service";

@Injectable()
export class WorkflowOrganizationLeadService{
    constructor(
        private readonly workflowCampaignService:WorkflowCampaignService,
        private readonly workflowOrganizationLeadRepository:WorkflowOrganizationLeadRepository,
        private readonly eventEmitter: EventEmitter2,
        private readonly generatedMessageService:GeneratedMessageService
    ){}

    async startWorkflowForOrganizationLead(organizationLeadId:number , campaignId:number){
        const campaignWorkflow = await this.workflowCampaignService.getWorkflowByCampaignId(campaignId)
        const { workflow } = campaignWorkflow

        if(! campaignWorkflow || ! workflow.isStartingNode ){
            throw new BadRequestException("Workflow not found")
        }

        const organizationLeadWorkflow:Partial<OrganizationLeadWorkflow> = {
            organizationLeadId,
            workflowId:campaignWorkflow.workflowId,
            status:OrganizationLeadWorkflowStatus.NOT_STARTED,
            executionTime: new Date(Date.now() + workflow.delayTime * 1000),
            maxWaitTime: null
        }

        await this.workflowOrganizationLeadRepository.createOrganizationLeadWorkflow(organizationLeadWorkflow)
        await this.generatedMessageService.updateStatusForMessagesByOrganizationLeadId(organizationLeadId,EmailStatus.IN_WORKFLOW)
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async processPendingWorkflows() {
        const pendingWorkflows = await this.workflowOrganizationLeadRepository.findPendingJobs();

        for (const workflow of pendingWorkflows) {
            const event = getEventForNodeType(workflow.workflow.type)
            this.eventEmitter.emit(event, workflow.organizationLeadId )
            await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId( workflow.organizationLeadId, { status:OrganizationLeadWorkflowStatus.IN_PROGRESS } )
        }
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async processMaxWaitTime(){
        const pendingWorkflows = await this.workflowOrganizationLeadRepository.findExpiredWaitingJobs();
        for (const workflow of pendingWorkflows) {
            await this.triggerNextNode(workflow, TreeEdge.NO)
        }
    }

    @OnEvent(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD)
    async markJobAsDoneForOrganizationLead(organizationLeadId:number){
        const organizationLeadWorkflow = await this.workflowOrganizationLeadRepository.getWorkflowByOrganizationLeadId(organizationLeadId)

        if(! organizationLeadWorkflow || organizationLeadWorkflow.maxWaitTime ){
            throw new BadRequestException("Organization lead workflow not found")
        }

        await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadId, { 
            maxWaitTime: new Date(Date.now() + organizationLeadWorkflow.workflow.waitTime * 1000 ),
            status:OrganizationLeadWorkflowStatus.WAITING_FOR_REPLY
        } )
    }

    @OnEvent(Events.TRIGGER_NEXT_NODE_ON_SUCCESS)
    async triggerSuccessNode(organizationLeadId:number){
        const organizationLeadWorkflow = await this.workflowOrganizationLeadRepository.getWorkflowByOrganizationLeadId(organizationLeadId)

        if(! organizationLeadWorkflow ){
            throw new BadRequestException("Organization lead workflow not found")
        }

        await this.triggerNextNode(organizationLeadWorkflow, TreeEdge.YES)
    }


    async triggerNextNode(organizationLeadWorkflow:OrganizationLeadWorkflow , edge:TreeEdge ){
        const nextNodeId = edge === TreeEdge.YES 
            ? organizationLeadWorkflow.workflow.onSuccess?.id || null
            : organizationLeadWorkflow.workflow.onFailure?.id || null

        if(!nextNodeId){
            await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadWorkflow.organizationLeadId, { 
                status:OrganizationLeadWorkflowStatus.COMPLETED
            })
            return
        }

        await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadWorkflow.organizationLeadId, { 
           workflowId: nextNodeId,
           status:OrganizationLeadWorkflowStatus.NOT_STARTED,
           executionTime: new Date(Date.now() + organizationLeadWorkflow.workflow.delayTime * 1000),
           maxWaitTime: null
        } )

        return 
    }
}