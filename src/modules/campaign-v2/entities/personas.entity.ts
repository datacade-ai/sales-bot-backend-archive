import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from 'src/entity-base/base.entity';
import { CampaignDetails } from './campaignsDetails.entity';
import { Campaign } from './campaigns.entity';

@Entity('persona')
export class Persona extends BaseEntity{

  @ManyToOne(() => CampaignDetails, campaign => campaign.personas)
  @JoinColumn({ name: 'campaign_details_id',foreignKeyConstraintName: 'campaignDetails-persona'})
  campaignDetails: CampaignDetails;

  @ManyToOne(() => Campaign, campaign => campaign.personas)
  @JoinColumn({ name: 'campaign_id',foreignKeyConstraintName: 'campaign-persona'})
  campaign: Campaign;

  @Column({name:"campaign_id",nullable:true})
  campaignId: number;

  // REMOVE THIS
  @Column({name:"campaign_details_id",nullable:true})
  campaignDetailsId: number;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({name:"job_titles",type:"varchar",array:true})
  jobTitles: string[];

  @Column({name:"seniority",type:"varchar",array:true})
  seniority: string[];

  @Column({ name: 'pain_point', type: 'varchar', array: true,default:"{}"})
  painPoints: string[];

  @Column({ name: 'key_feature', type: 'varchar', array: true,default:"{}"})
  keyFeatures: string[];
}
