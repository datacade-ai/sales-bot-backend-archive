import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from "typeorm";
import { Campaign } from "./campaigns.entity";

@Entity()
export class CampaignSettings {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    campaign_id: number;

    @OneToOne(() => Campaign, campaign => campaign.campaign_settings)
    @JoinColumn({ name: 'campaign_id' })
    campaign: Campaign;

    @Column()
    email_send_time: Date;

    @Column()
    timezone: string;
}
