import { Entity, PrimaryGeneratedColumn, Column, BeforeInsert, BeforeUpdate, OneToOne, JoinColumn, OneToMany } from "typeorm";
import { Campaign } from "./campaigns.entity"; // Corrected import path
import { arrayToCommaSeparatedString } from "../../../utils/utils";
import { BaseEntity } from "src/entity-base/base.entity";
import { Persona } from "./personas.entity";

@Entity()
export class CampaignDetails extends BaseEntity{
    @OneToOne(() => Campaign, campaign => campaign.campaignDetails)
    @JoinColumn({ name: "campaign_id",foreignKeyConstraintName: 'campaign-campaignDetails'})
    campaign: Campaign;

    @Column({name: 'product_service_description'})
    productServiceDescription: string;

    @Column()
    purpose: string;

    @Column({name: 'product_service_name'})
    productServiceName: string;

    @Column({name: 'product_service'})
    productService: string;

    @Column({type:"float",name: 'price_per_year_usd'})
    pricePerYearUSD: number;

    @Column({type:"text",name: 'job_titles', array: true})
    jobTitles: string[];

    @Column({name: 'target_previous_leads',default:false})
    targetPreviousLeads: boolean;

    @Column({type:"text",name: 'pain_points', array: true})
    painPoints: string[];

    @Column({type:"text",name: 'key_features', array: true})
    keyFeatures: string[];

    @Column({type:"text",name: 'proof_points', array: true})
    proofPoints: string[];

    @OneToMany(() => Persona, persona => persona.campaignDetails)
    personas: Persona[];
}
