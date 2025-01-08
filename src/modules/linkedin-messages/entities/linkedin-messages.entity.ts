import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";
import { OrganizationLead } from "src/modules/lead-management/entities/organizationLeads.entity";
import { LinkedinAccount } from "src/modules/linkedin/entities/linkedin-account.entity";
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";

@Entity()
export class LinkedinMessages extends BaseEntity {

    @Column({name:"organization_lead_id"})
    organizationLeadId: number;

    @Column({name:"campaign_id"})
    campaignId: number;

    @ManyToOne(() => Campaign)
    @JoinColumn({name:"campaign_id"})
    campaign: Campaign;

    @ManyToOne(() => OrganizationLead)
    @JoinColumn({name:"organization_lead_id"})
    organizationLead: OrganizationLead;

    @Column({name:"linkedin_account_id"})
    linkedinAccountId: number;

    @ManyToOne(() => LinkedinAccount)
    @JoinColumn({name:"linkedin_account_id"})
    linkedinAccount: LinkedinAccount;

    @Column({name:"is_incoming"})
    isIncoming: boolean;

    @Column({name:"content"})
    content: string;
}
