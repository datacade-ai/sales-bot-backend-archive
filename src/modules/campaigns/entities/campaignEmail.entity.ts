import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { Campaign } from "./campaigns.entity";
import { CampaignEmailLead } from "./campaignEmailLead.entity";

@Entity('campaign_emails')
export class CampaignEmail {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'campaign_id' })
    campaign_id: number;

    @Column()
    subject: string;

    @Column()
    body: string;

    @Column({ type: "enum", enum: ["approved", "reject"] })
    status: 'approved' | 'reject';

    @ManyToOne(() => Campaign, campaign => campaign.campaign_emails)
    @JoinColumn({ name: 'campaign_id' })
    campaign: Campaign;

    @OneToMany(() => CampaignEmailLead, campaignEmailLead => campaignEmailLead.campaign_email)
    campaign_email_leads: CampaignEmailLead[];
}
