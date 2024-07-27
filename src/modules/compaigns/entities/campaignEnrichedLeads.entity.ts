import { Entity,PrimaryGeneratedColumn,Column,CreateDateColumn,UpdateDateColumn } from "typeorm";

@Entity({name: 'campaign_enriched_leads'})
export class CampaignEnrichedLeads {
    @PrimaryGeneratedColumn()
    id: number

    @Column({name: 'campaign_id'})
    campaignId: number

    @Column({name:'email_address'})
    emailAddress: string

    @CreateDateColumn({name: 'created_at'})
    createdAt: Date

    @UpdateDateColumn({name: 'updated_at'})
    updatedAt: Date
}