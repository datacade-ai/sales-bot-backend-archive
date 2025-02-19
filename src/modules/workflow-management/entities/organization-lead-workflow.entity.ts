import { Workflow } from "./workflow.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";
import { OrganizationLead } from "src/modules/lead-management/platform/entities/organizationLeads.entity";
import { OrganizationLeadWorkflowStatus } from "../enum/workflow-node-status.enum";

@Entity({name:"organization_lead_workflow"})
export class OrganizationLeadWorkflow extends BaseEntity{

    @OneToOne(()=>OrganizationLead,{nullable:false})
    @JoinColumn({name:"organization_lead_id"})
    organizationLead:OrganizationLead;

    @ManyToOne(()=>Workflow,{nullable:false})
    @JoinColumn({name:"workflow_id"})
    workflow:Workflow;

    @Column({name:"workflow_id",nullable:false})
    workflowId:number;

    @Column({name:"organization_lead_id",nullable:false})
    organizationLeadId:number;

    @Column({name:"execution_time",nullable:false})
    executionTime:Date;

    @Column({name:"max_wait_time",nullable:true})
    maxWaitTime:Date;

    @Column({name:"status",nullable:false})
    status:OrganizationLeadWorkflowStatus;
}