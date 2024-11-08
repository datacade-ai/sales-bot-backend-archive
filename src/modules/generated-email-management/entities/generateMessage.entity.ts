import { BaseEntity } from "src/entity-base/base.entity";
import { Lead } from "src/modules/lead-management/entities/leads.entity";
import { Entity,Column, JoinColumn, ManyToOne, OneToMany, OneToOne } from "typeorm";
import {EmailStatus} from '../dto/statuses.enum'
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";
import { ScheduledMessages } from "./scheduledMessages.entity";
import { Followups } from "./followup.entity";
import { EmailThreads } from "src/modules/mail/meassage-storage/entities/emailThread.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

@Entity("generate_message")
export class GenerateMessage  extends BaseEntity{
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @ManyToOne(() => Lead)
    @JoinColumn({name: "lead_id", foreignKeyConstraintName: "lead-generatedMessage"})
    lead:Lead;

    @Column({name:"lead_id"})
    leadId: number;

    @ManyToOne(() => Campaign , campaign => campaign.generatedMessages)
    @JoinColumn({name: "campaign_id", foreignKeyConstraintName: "campaign-generatedMessage"})
    campaign:Campaign;

    @Column({name:"campaign_id"})
    campaignId: number;

    @OneToMany(() => Followups, followups => followups.generatedMessage)
    followups: Followups[];

    @OneToMany(() => ScheduledMessages, scheduledMessages => scheduledMessages.generatedMessage)
    scheduledMessages: ScheduledMessages[];

    @Column()
    body: string;

    @Column()
    subject: string;

    @Column({type:"varchar",default: EmailStatus.PENDING})
    status: EmailStatus;

    @Column({type:"int",default: 0})
    version: number;

    @Column({name:"is_current",type:"bool",default: true})
    isCurrent: boolean;

    @Column({name:"parent_message_id",nullable:true})
    parentMessageId: number;

    @OneToOne(() => EmailThreads, thread => thread.generatedMessage)
    thread: EmailThreads;

    @Column({name:"is_discarded",type:"bool",default: false})
    isDiscarded: boolean;
}