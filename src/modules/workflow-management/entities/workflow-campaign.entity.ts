import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";
import { Workflow } from "./workflow.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";

@Entity({name:"workflow_campaigns"})
export class WorkflowCampaign extends BaseEntity{
    @ManyToOne(()=>Campaign,{nullable:false})
    @JoinColumn({name:"campaign_id"})
    campaign:Campaign;

    @ManyToOne(()=>Workflow,{nullable:false})
    @JoinColumn({name:"workflow_id"})
    workflow:Workflow;

    @Column({name:"campaign_id",nullable:false})
    campaignId:number;

    @Column({name:"workflow_id",nullable:false})
    workflowId:number;
}