import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from "typeorm";
import { Campaign } from "./campaigns.entity";
import { BaseEntity } from "src/entity-base/base.entity";

@Entity()
export class CampaignSettings extends BaseEntity{
    @OneToOne(() => Campaign, campaign => campaign.campaignSettings)
    @JoinColumn({ name: 'campaign_id',foreignKeyConstraintName: 'campaign-campaignSettings'})
    campaign: Campaign;

    @Column({name: 'email_send_time'})
    emailSendTime: Date;

    @Column({name: 'timezone'})
    timezone: string;
}
