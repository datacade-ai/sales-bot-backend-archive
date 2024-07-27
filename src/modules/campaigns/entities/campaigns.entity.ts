import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, OneToMany,Index } from "typeorm";
import { CampaignDetails } from "./campaignsDetails.entity"; 
import { CampaignSettings } from "./campaignSetting.entity"; 
import { CampaignStatus } from "src/constants/CampaignConstant";
import { CampaignEmail } from "./campaignEmail.entity";

@Entity()
@Index(["name"], { unique: true })
export class Campaign {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string;

    @Column({ default: false })
    is_deleted: boolean;

    @Column({ default: true })
    is_active: boolean;

    @Column({ default: true })
    is_published: boolean;

    @Column({ default: true })
    original_campaign_id: number;

    @Column({ default: true })
    user_organization_id: number;
    
    @Column({ default: true })
    duplicate_campaign_id: number;
    
    @Column({
        type: 'enum',
        enum: CampaignStatus,
        default: CampaignStatus.NEW,
        nullable: true,
    })
    status: CampaignStatus;

    @Column({ default: true })
    version: number;

    @Column({ type: 'varchar', nullable: true })
    reason: string;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;

    @OneToOne(() => CampaignDetails, campaignDetails => campaignDetails.campaign)
    campaign_details: CampaignDetails;

    @OneToOne(() => CampaignSettings, campaignSettings => campaignSettings.campaign)
    campaign_settings: CampaignSettings;

    @OneToMany(() => CampaignEmail, campaignEmail => campaignEmail.campaign)
    campaign_emails: CampaignEmail[];
}
