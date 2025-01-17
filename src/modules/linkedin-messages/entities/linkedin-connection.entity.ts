import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";
import { LinkedinAccount } from "src/modules/linkedin/entities/linkedin-account.entity";
import { OrganizationLead } from 'src/modules/lead-management/entities/organizationLeads.entity';
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";

export enum LinkedinConnectionStatus {
    PENDING = "PENDING",
    CONNECTED = "CONNECTED"
}

@Entity({name:"linkedin_connections"})
export class LinkedinConnections extends BaseEntity {
    @Column({name:"linkedin_account_id"})
    linkedinAccountId: number;

    @ManyToOne(() => LinkedinAccount)
    @JoinColumn({name:"linkedin_account_id"})
    linkedinAccount: LinkedinAccount;

    @Column({name:"organization_lead_id"})
    organizationLeadId: number;

    @ManyToOne(() => OrganizationLead)
    @JoinColumn({name:"organization_lead_id"})
    organizationLead: OrganizationLead;

    @Column({name:"campaign_id"})
    campaignId: number;

    @ManyToOne(() => Campaign)
    @JoinColumn({name:"campaign_id"})
    campaign: Campaign;

    @Column({name:"status", default: LinkedinConnectionStatus.PENDING})
    status: LinkedinConnectionStatus;

    @Column({name:"content", nullable: true})
    content: string;
}
