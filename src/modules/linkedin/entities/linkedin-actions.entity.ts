import { Column, Entity,JoinColumn,ManyToOne, OneToOne } from "typeorm";
import { BaseEntity } from 'src/entity-base/base.entity';
import { LinkedinAccount } from "./linkedin-account.entity";
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";
import { OrganizationLead } from 'src/modules/lead-management/platform/entities/organizationLeads.entity';
import { ContentEntity } from "src/modules/content/entities/content.entity";

export enum LinkedinActionType {
    CONNECT = "CONNECT",
    MESSAGE = "MESSAGE"
}

export enum LinkedinActionStatus {
    PENDING = "PENDING",    
    COMPLETED = "COMPLETED",
    FAILED = "FAILED",
    WAITING_FOR_RESPONSE = "WAITING_FOR_RESPONSE"
}

@Entity("linkedin_actions")
export class LinkedinActions extends BaseEntity {
    @Column({ name: "linkedin_account_id" })
    linkedinAccountId: number;

    @ManyToOne(() => LinkedinAccount)
    @JoinColumn({ name: "linkedin_account_id" })
    linkedinAccount: LinkedinAccount;

    @Column({ name: "organization_lead_id" })
    organizationLeadId: number;

    @ManyToOne(() => OrganizationLead)
    @JoinColumn({ name: "organization_lead_id" })
    organizationLead: OrganizationLead;

    @Column({ name: "action_type", type:"varchar" })
    actionType: LinkedinActionType;

    @Column({ name: "action_status", type:"varchar",default: LinkedinActionStatus.PENDING })
    actionStatus: LinkedinActionStatus;

    @JoinColumn({name:"action_content_id"})
    @OneToOne(() => ContentEntity,{nullable:true})
    actionContent: ContentEntity;

    @Column({name:"action_content_id",nullable:true})
    actionContentId: number;

    @Column({name:"campaign_id"})
    campaignId: number;

    @ManyToOne(() => Campaign)
    @JoinColumn({name:"campaign_id"})
    campaign: Campaign;
}