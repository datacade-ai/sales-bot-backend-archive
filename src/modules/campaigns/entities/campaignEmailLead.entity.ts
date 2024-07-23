import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn,CreateDateColumn,UpdateDateColumn } from "typeorm";
import { CampaignEmail } from "./campaignEmail.entity";

@Entity('campaign_email_leads')
export class CampaignEmailLead {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ name: 'campaign_email_id' })
    campaign_email_id: number;

    @Column({ type: "jsonb" })
    employee_research: object;

    @Column()
    recipient_employee_name: string;

    @Column()
    recipient_employee_title: string;

    @Column()
    recipient_organization: string;

    @Column()
    recipient_employee_email: string;

    @Column()
    recipient_employee_location: string;

    @CreateDateColumn({name: 'created_at'})
    createdAt: Date

    @UpdateDateColumn({name: 'updated_at'})
    updatedAt: Date

    @ManyToOne(() => CampaignEmail, campaignEmail => campaignEmail.campaign_email_leads)
    @JoinColumn({ name: 'campaign_email_id' })
    campaign_email: CampaignEmail;

    @Column({ type: 'jsonb', nullable: true })
    recipient_employee_apollo: object;

    @Column({ type: 'jsonb', nullable: true })
    recipient_organization_apollo: object;
}