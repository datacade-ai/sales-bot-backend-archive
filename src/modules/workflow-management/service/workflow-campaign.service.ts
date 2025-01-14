import { BadRequestException, Injectable } from "@nestjs/common";
import { WorkflowCampaignRepository } from "../reposotories/workflow-campaign.repository";
import { Events } from "src/events/events.enum";
import { ConnectCampaignWorkflowDto } from "../dto/connect-campaign-workflow.dto";
import { OnEvent } from "@nestjs/event-emitter";
import { WorkflowManagementService } from "./workflow-management.service";

@Injectable()
export class WorkflowCampaignService{
    constructor(
        private readonly workflowCampaignRepository:WorkflowCampaignRepository,
        private readonly workflowManagementService:WorkflowManagementService
    ){}

    @OnEvent(Events.CONNECT_CAMPAIGN_TO_WORKFLOW)
    async connectCampaignToWorkflow(payload:ConnectCampaignWorkflowDto){
        const workflow = await this.workflowManagementService.getWorkflowById(payload.workflowId)
        if(!workflow){
            throw new BadRequestException("Workflow not found")
        }

        await this.workflowCampaignRepository.createWorkflowCampaign(payload.campaignId,payload.workflowId)
    }

    async getWorkflowByCampaignId(campaignId:number){
        return this.workflowCampaignRepository.getWorkflowByCampaignId(campaignId)
    }
}
