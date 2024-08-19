import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToOne, OneToMany,Index, JoinColumn, ManyToOne } from "typeorm";
import { CampaignDetails } from "./campaignsDetails.entity"; 
import { CampaignSettings } from "./campaignSetting.entity"; 
import { CampaignStatus } from "src/constants/CampaignConstant";
import { BaseEntity } from "src/entity-base/base.entity";
import { SearchParameters } from "./campaignsSearchParams.entity";
import { UserOrganization } from "src/modules/roles/entities/userOrganization.entity";
import { Approch } from "../dto/approch.enum";

@Entity()
@Index(["name"], { unique: true })
export class Campaign extends BaseEntity {
    @Column()
    name: string;

    @Column({name:"approch",nullable:true})
    approach: Approch;    

    @Column({name:'duplicate_campaign_id',nullable:true })
    duplicateCampaignId: number;
    
    @Column({name:'organization_campaign_id',nullable:true })
    originalCampaignId: number;

    @ManyToOne(()=>UserOrganization)
    @JoinColumn({name:'user_organization_id',foreignKeyConstraintName:'userOrganization-campaign'})
    userOrganization: UserOrganization;
    
    @Column({
        type: 'varchar',
        default: CampaignStatus.NEW
    })
    status: CampaignStatus;

    @Column({default:0})
    version: number;

    @Column({ type: 'varchar', nullable: true })
    reason: string;
    
    @Column({ default: true,name:'is_active' })
    isActive: boolean;

    @Column({ default: true,name:'is_published' })
    isPublished: boolean;

    @OneToOne(() => CampaignDetails, campaignDetails => campaignDetails.campaign)
    campaignDetails: CampaignDetails;

    @OneToOne(() => CampaignSettings, campaignSettings => campaignSettings.campaign)
    campaignSettings: CampaignSettings;

    @OneToOne(()=>SearchParameters, searchParams => searchParams.campaign)
    searchParameters: SearchParameters;
}
