import { BaseEntity } from "src/entity-base/base.entity";
import { Lead } from "src/modules/lead-management/entities/leads.entity";
import { Entity,Column, JoinColumn, ManyToOne } from "typeorm";
import {EmailStatus} from '../dto/statuses.enum'
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";

@Entity("generate_message")
export class GenerateMessage  extends BaseEntity{

    @ManyToOne(type => Lead)
    @JoinColumn({name: "lead_id", foreignKeyConstraintName: "lead-generatedMessage"})
    lead:Lead;

    @ManyToOne(type => Campaign)
    @JoinColumn({name: "campaign_id", foreignKeyConstraintName: "campaign-generatedMessage"})
    campaign:Campaign;

    @Column()
    body: string;

    @Column()
    subject: string;

    @Column({type:"varchar",default: EmailStatus.PENDING})
    status: EmailStatus;
}