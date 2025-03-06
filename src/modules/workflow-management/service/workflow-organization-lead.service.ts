import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { WorkflowCampaignService } from "./workflow-campaign.service";
import { OrganizationLeadWorkflowStatus } from "../enum/workflow-node-status.enum";
import { OrganizationLeadWorkflow } from "../entities/organization-lead-workflow.entity";
import { WorkflowOrganizationLeadRepository } from "../reposotories/workflow-organization-lead.repository";
import { Cron, CronExpression } from "@nestjs/schedule";
import { TreeEdge } from "../enum/tree-edege.dto";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { getEventForNodeType } from "../dto/create-workflow.dto";
import { ContentService } from "src/modules/content/content.service";
import { ContentType } from "src/modules/content/entities/content.entity";
import { WorkflowManagementService } from "./workflow-management.service";

@Injectable()
export class WorkflowOrganizationLeadService{
    private readonly logger = new Logger(WorkflowOrganizationLeadService.name);

    constructor(
        private readonly workflowCampaignService:WorkflowCampaignService,
        private readonly workflowOrganizationLeadRepository:WorkflowOrganizationLeadRepository,
        private readonly workflowManagementService:WorkflowManagementService,
        private readonly eventEmitter: EventEmitter2,
        private readonly contentService:ContentService
    ){}

    async startWorkflowForOrganizationLead(organizationLeadId:number , campaignId:number){
        this.logger.log(`Starting workflow for organization lead ${organizationLeadId} with campaign ${campaignId}`);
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
        this.eventEmitter.emit(Events.CHANGE_CONTENT_TO_IN_WORKFLOW, organizationLeadId)
        this.eventEmitter.emit(Events.MARK_LEAD_AS_IN_WORKFLOW, organizationLeadId)
        this.logger.log(`Workflow started successfully for organization lead ${organizationLeadId}`);
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async processPendingWorkflows() {
        const pendingWorkflows = await this.workflowOrganizationLeadRepository.findPendingJobs();
        
        for (const workflow of pendingWorkflows) {
            this.logger.log(`Found ${pendingWorkflows.length} pending workflows to process`);
            const content = await this.contentService.getInWorkflowContentByOrganizationLeadIdAndType(
                workflow.organizationLeadId,
                workflow.workflow.type
            )

            if (content.length === 0) {
                this.logger.log(`No content found for organization lead ${workflow.organizationLeadId} with type ${workflow.workflow.type}`);
                continue;
            }

            const event = getEventForNodeType(workflow.workflow.type)
            
            this.eventEmitter.emit(event, {
                organizationLeadId:workflow.organizationLeadId,
                contentId:content[0].id
            })

            await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId( workflow.organizationLeadId, { status:OrganizationLeadWorkflowStatus.IN_PROGRESS } )
        }
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async processMaxWaitTime(){
        const pendingWorkflows = await this.workflowOrganizationLeadRepository.findExpiredWaitingJobs();
        for (const workflow of pendingWorkflows) {
            this.logger.log(`Found ${pendingWorkflows.length} expired waiting jobs to process`);
            await this.triggerNextNode(workflow, TreeEdge.NO)
        }
    }

    @OnEvent(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD)
    async markJobAsDoneForOrganizationLead(organizationLeadId:number){
        this.logger.log(`Marking job as done for organization lead ${organizationLeadId}`);
        const organizationLeadWorkflow = await this.workflowOrganizationLeadRepository.getWorkflowByOrganizationLeadIdAndStatus(organizationLeadId,OrganizationLeadWorkflowStatus.IN_PROGRESS)

        if(! organizationLeadWorkflow || organizationLeadWorkflow.maxWaitTime ){
            throw new BadRequestException("Organization lead workflow not found")
        }

        await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadId, { 
            maxWaitTime: new Date(Date.now() + organizationLeadWorkflow.workflow.waitTime * 1000 ),
            status:OrganizationLeadWorkflowStatus.WAITING_FOR_REPLY
        } )
        this.logger.log(`Successfully marked job as done for organization lead ${organizationLeadId}`);
    }

    async triggerNextNode(organizationLeadWorkflow:OrganizationLeadWorkflow , edge:TreeEdge ){
        this.logger.log(`Triggering next node for organization lead ${organizationLeadWorkflow.organizationLeadId} with edge ${edge}`);
        const nextNode = edge === TreeEdge.YES 
            ? organizationLeadWorkflow.workflow.onSuccess || null
            : organizationLeadWorkflow.workflow.onFailure || null

        if( ! nextNode ){
            this.logger.log(`Workflow completed for organization lead ${organizationLeadWorkflow.organizationLeadId}`);
            await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadWorkflow.organizationLeadId, { 
                status:OrganizationLeadWorkflowStatus.COMPLETED
            })
            return
        }

        await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadWorkflow.organizationLeadId, { 
           workflowId: nextNode.id,
           status:OrganizationLeadWorkflowStatus.NOT_STARTED,
           executionTime: new Date(Date.now() + nextNode.delayTime * 1000),
           maxWaitTime: null
        } )
        
        this.logger.log(`Successfully moved to next node for organization lead ${organizationLeadWorkflow.organizationLeadId}`);
        return 
    }

    @OnEvent(Events.TERMINATE_WORKFLOW)
    async terminateWorkflow(organizationLeadId:number){
        this.logger.log(`Terminating workflow for organization lead ${organizationLeadId}`);

        await this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadId, { 
            status:OrganizationLeadWorkflowStatus.COMPLETED
        })

        this.logger.log(`Successfully terminated workflow for organization lead ${organizationLeadId}`);
    }

    @OnEvent(Events.TRIGGER_SUCCESS_NODE_FOR_CONNECTION_MESSAGE)
    async triggerSuccessNodeForConnectionMessage(organizationLeadId:number){
        const organizationLeadWorkflow = await this.workflowOrganizationLeadRepository.getWorkflowByOrganizationLeadIdAndStatus(organizationLeadId,OrganizationLeadWorkflowStatus.WAITING_FOR_REPLY)
        const campaignId = organizationLeadWorkflow.organizationLead.campaignId
        const campaign = await this.workflowCampaignService.getWorkflowByCampaignId(campaignId)
        
        const linkedinConnectionNode = await this.workflowCampaignService.getLinkedinConnectionNodeFromWorkflow(campaign.workflow)
        const workflow = await this.workflowManagementService.getWorkflowByUniqueId(linkedinConnectionNode.uniqueId)

        if( organizationLeadWorkflow.workflow.type != ContentType.LINKEDIN_CONNECTION_MESSAGE){
            return this.workflowOrganizationLeadRepository.updateByOrganizationLeadId(organizationLeadId, {
                workflowId: workflow.id,
                status:OrganizationLeadWorkflowStatus.NOT_STARTED,
                executionTime: new Date(Date.now() + workflow.delayTime * 1000),
                maxWaitTime: null
            })
        }

        await this.triggerNextNode(organizationLeadWorkflow, TreeEdge.YES)
    }
}