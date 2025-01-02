import { Column, Entity,JoinColumn,ManyToOne } from "typeorm";
import { BaseEntity } from 'src/entity-base/base.entity';
import { LinkedinAccount } from "./linkedin-account.entity";
import { Lead } from "src/modules/lead-management/entities/leads.entity";
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";


export enum LinkedinActionType {
    CONNECT = "CONNECT",
    MESSAGE = "MESSAGE"
}

export enum LinkedinActionStatus {
    PENDING = "PENDING",
    COMPLETED = "COMPLETED"
}

export class ActionData {
    messageBody?: string;
    messageSubject?: string;
} 

@Entity("linkedin_actions")
export class LinkedinActions extends BaseEntity {
    @Column({ name: "linkedin_account_id" })
    linkedinAccountId: number;

    @ManyToOne(() => LinkedinAccount)
    @JoinColumn({ name: "linkedin_account_id" })
    linkedinAccount: LinkedinAccount;

    @Column({ name: "lead_id" })
    leadId: number;

    @ManyToOne(() => Lead)
    @JoinColumn({ name: "lead_id" })
    lead: Lead;

    @Column({ name: "action_type", type:"varchar" })
    actionType: LinkedinActionType;

    @Column({ name: "action_status", type:"varchar",default: LinkedinActionStatus.PENDING })
    actionStatus: LinkedinActionStatus;

    @Column({name:"action_data", type: "jsonb"})
    actionData:ActionData

    @Column({name:"campaign_id"})
    campaignId: number;

    @ManyToOne(() => Campaign)
    @JoinColumn({name:"campaign_id"})
    campaign: Campaign;
}