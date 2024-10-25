import { Entity, Column, OneToOne, JoinColumn, OneToMany } from "typeorm";
import { Campaign } from "./campaigns.entity"; // Corrected import path
import { BaseEntity } from "src/entity-base/base.entity";
import { Persona } from "./personas.entity";
import { Approch } from "../dto/approch.enum";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

export enum ProductService{
    PRODUCT = "product",
    SERVICE = "service"
}

@Entity()
export class CampaignDetails extends BaseEntity{

    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @OneToOne(() => Campaign, campaign => campaign.campaignDetails)
    @JoinColumn({ name: "campaign_id",foreignKeyConstraintName: 'campaign-campaignDetails'})
    campaign: Campaign;

    @Column({name:"approch",nullable:true,default:Approch.PERSONALIZED})
    approach: Approch;   

    @Column({name: 'product_service_description'})
    productServiceDescription: string;

    @Column()
    purpose: string;

    @Column({name: 'product_service_name'})
    productServiceName: string;

    @Column({name: 'product_service',type: 'varchar', default: ProductService.PRODUCT})
    productService: ProductService;

    @Column({name:"target_company_product_service", nullable:true, type: 'varchar', default: ProductService.PRODUCT})
    targetCompanyProductService: string;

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
