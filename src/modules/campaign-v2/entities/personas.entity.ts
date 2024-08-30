import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from 'src/entity-base/base.entity';
import { CampaignDetails } from './campaignsDetails.entity';

@Entity('persona')
export class Persona extends BaseEntity{

  @ManyToOne(() => CampaignDetails, campaign => campaign.personas)
  @JoinColumn({ name: 'campaign_details_id',foreignKeyConstraintName: 'campaignDetails-persona'})
  campaignDetails: CampaignDetails;

  @Column({name:"campaign_details_id"})
  campaignDetailsId: number;

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({name:"job_titles",type:"varchar",array:true})
  jobTitles: string[];

  @Column({name:"seniority",type:"varchar",array:true})
  seniority: string[];

  @Column({name:"function",type:"varchar",array:true})
  function: string[];

  @Column({type:"int",name: 'pain_points', array: true})
  painPointsMapping: number[];

  @Column({type:"int",name: 'key_features', array: true})
  keyFeaturesMapping: number[];

  @Column({type:"int",name: 'proof_points', array: true})
  proofPointsMapping: number[];
}
