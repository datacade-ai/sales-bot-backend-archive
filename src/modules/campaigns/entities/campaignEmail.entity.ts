import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn,CreateDateColumn,UpdateDateColumn } from "typeorm";

import { Campaign } from "./campaigns.entity";
import { CampaignEmailLead } from "./campaignEmailLead.entity";
import { CampaignEmailStatus } from "../dto/campaignEmailStatus.enum";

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

    @Column({ type: "enum", enum: CampaignEmailStatus })
    status: CampaignEmailStatus;

    @CreateDateColumn({name: 'created_at'})
    createdAt: Date

    @UpdateDateColumn({name: 'updated_at'})
    updatedAt: Date

    @ManyToOne(() => Campaign, campaign => campaign.campaign_emails)
    @JoinColumn({ name: 'campaign_id' })
    campaign: Campaign;

    @OneToMany(() => CampaignEmailLead, campaignEmailLead => campaignEmailLead.campaign_email)
    campaign_email_leads: CampaignEmailLead[];

    @Column({ type: 'integer', nullable: true })
    email_id: number;

    @Column({ nullable: true })
    email_type: String;

    

    
}
