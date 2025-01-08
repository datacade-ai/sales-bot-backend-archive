import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WorkflowCampaign } from "../entities/workflow-campaign.entity";

export class WorkflowCampaignRepository{
    constructor(
        @InjectRepository(WorkflowCampaign)
        private readonly workflowCampaignRepository:Repository<WorkflowCampaign>,
    ){}

    async createWorkflowCampaign(campaignId:number,workflowId:number){
        const workflowCampaign = this.workflowCampaignRepository.create({campaignId,workflowId})
        return this.workflowCampaignRepository.save(workflowCampaign)
    }

    async getWorkflowByCampaignId(campaignId:number){
        return this.workflowCampaignRepository.findOne({
            where:{
                campaignId
            },
            relations:{
                workflow:true,
                campaign:true
            }
        })
    }

    async getWorkflowByWorkflowUniqueId(workflowUniqueId:string){
        return this.workflowCampaignRepository.findOne({
            where:{
                workflow: {
                    uniqueId:workflowUniqueId
                }
            },
            relations:{
                workflow:true,
                campaign:true
            }
        })
    }
}