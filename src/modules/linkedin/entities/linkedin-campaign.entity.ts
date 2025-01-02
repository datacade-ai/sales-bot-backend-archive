import { Column, Entity, ManyToOne, JoinColumn } from "typeorm";
import { BaseEntity } from 'src/entity-base/base.entity';
import { Campaign } from 'src/modules/campaign-v2/entities/campaigns.entity';
import { LinkedinAccount } from './linkedin-account.entity';

@Entity({name: "linkedin_campaigns"})
export class LinkedinCampaign extends BaseEntity {
    @Column({name: "campaign_id"})
    campaignId: number;

    @ManyToOne(() => Campaign, campaign => campaign.linkedinAccounts)
    @JoinColumn({ name: "campaign_id" })
    campaign: Campaign;

    @Column({name: "linkedin_account_id"})
    linkedinAccountId: number;

    @ManyToOne(() => LinkedinAccount, account => account.campaigns)
    @JoinColumn({ name: "linkedin_account_id" })
    linkedinAccount: LinkedinAccount;

    @Column({name: "is_deleted", default: false})
    isDeleted: boolean;
}
