import { BadRequestException, Injectable } from "@nestjs/common";
import { WorkflowCampaignRepository } from "../reposotories/workflow-campaign.repository";
import { Events } from "src/events/events.enum";
import { ConnectCampaignWorkflowDto } from "../dto/connect-campaign-workflow.dto";
import { OnEvent } from "@nestjs/event-emitter";
import { WorkflowManagementService } from "./workflow-management.service";
import { NodeDto, WorkflowDto } from "../dto/create-workflow.dto";
import { Workflow } from "../entities/workflow.entity";
import { ContentType } from "src/modules/content/entities/content.entity";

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

    async getLinkedinConnectionNodeFromWorkflow(workflow:Workflow){
        const node = await this.buildNodeStructure(workflow)

        return this.traverseNodeFindLinkedinConnectionNode(node)
    }

    async traverseNodeFindLinkedinConnectionNode(node: NodeDto): Promise<NodeDto | null> {
        if (!node) return null;
    
        if (node.type === ContentType.LINKEDIN_CONNECTION_MESSAGE) {
            return node;
        }
    
        if (node.onSuccess) {
            const successResult = await this.traverseNodeFindLinkedinConnectionNode(node.onSuccess);
            if (successResult) return successResult;
        }
    
        if (node.onFailure) {
            return this.traverseNodeFindLinkedinConnectionNode(node.onFailure);
        }
    
        return null;
    }
    

    async buildNodeStructure(currentWorkflow: Workflow): Promise<NodeDto> {
        if (!currentWorkflow) return null;

        const node: NodeDto = {
            uniqueId: currentWorkflow.uniqueId,
            isStartingNode: currentWorkflow.isStartingNode,
            type: currentWorkflow.type,
            waitTime: currentWorkflow.waitTime,
            delayTime: currentWorkflow.delayTime,
            onSuccessId: currentWorkflow.onSuccessId,
            onFailureId: currentWorkflow.onFailureId,
            onSuccess: null,
            onFailure: null
        };

        if (currentWorkflow.onSuccessId) {
            const successWorkflow = await this.workflowManagementService.getWorkflowByUniqueId( currentWorkflow.onSuccessId );
            node.onSuccess = await this.buildNodeStructure(successWorkflow);
        }

        if (currentWorkflow.onFailureId) {
            const failureWorkflow = await this.workflowManagementService.getWorkflowByUniqueId( currentWorkflow.onFailureId );
            node.onFailure = await this.buildNodeStructure(failureWorkflow);
        }

        return node;
    };

    async getWorkflowFromCampaignId(campaignId: number): Promise<WorkflowDto> {
        const { workflow: startingWorkflow } = await this.getWorkflowByCampaignId(campaignId);
        
        const rootNode = await this.buildNodeStructure(startingWorkflow);

        const collectNodes = (node: NodeDto): NodeDto[] => {
            if (!node) return [];
            return [node, ...collectNodes(node.onSuccess), ...collectNodes(node.onFailure)];
        };

        return {
            startNodeId: startingWorkflow.id.toString(),
            nodes: collectNodes(rootNode)
        };
    }
}
