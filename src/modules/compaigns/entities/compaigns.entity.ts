import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne } from "typeorm";
import { CampaignDetails } from "./compaignsDetails.entity"; 
import { CampaignSettings } from "./compaignSetting.entity"; 

@Entity()
export class Campaign {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column({ default: false })
    is_deleted: boolean;

    @Column({ default: true })
    is_active: boolean;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;

    @OneToOne(() => CampaignDetails, campaignDetails => campaignDetails.campaign)
    campaign_details: CampaignDetails;

    @OneToOne(() => CampaignSettings, campaignSettings => campaignSettings.campaign)
    campaign_settings: CampaignSettings;
}
