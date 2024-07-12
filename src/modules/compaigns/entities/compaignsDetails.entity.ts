import { Entity, PrimaryGeneratedColumn, Column, BeforeInsert, BeforeUpdate, OneToOne, JoinColumn } from "typeorm";
import { Campaign } from "./compaigns.entity"; // Corrected import path
import { arrayToCommaSeparatedString } from "../../../utils/convertArrayToCommaSeparated";

@Entity()
export class CampaignDetails {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    campaign_id: number;

    @OneToOne(() => Campaign, campaign => campaign.campaign_details)
    @JoinColumn({ name: "campaign_id" })
    campaign: Campaign;

    @Column()
    product_service_description: string;

    @Column("text")
    pain_points: string | string[];

    @Column("text")
    key_features: string | string[];

    @Column("text")
    proof_points: string | string[];

    @Column()
    purpose: string;

    @Column()
    product_service_name: string;

    @Column()
    product_service: string;

    @Column("float")
    price_per_year_usd: number;

    @Column("text")
    job_titles: string | string[];

    @Column()
    target_prev_leads: boolean;

    @Column("json")
    search_parameters: any;

    @BeforeInsert()
    @BeforeUpdate()
    transformArraysToStrings() {
        this.pain_points = arrayToCommaSeparatedString(this.pain_points);
        this.key_features = arrayToCommaSeparatedString(this.key_features);
        this.proof_points = arrayToCommaSeparatedString(this.proof_points);
        this.job_titles = arrayToCommaSeparatedString(this.job_titles);
    }
}
