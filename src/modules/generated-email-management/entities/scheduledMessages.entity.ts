import { BaseEntity } from "src/entity-base/base.entity";
import { Entity,Column, JoinColumn, ManyToOne } from "typeorm";
import { GenerateMessage } from "./generateMessage.entity";
import { ScheduleStatus } from "../dto/scheduleStatus.enum";
import { Organizations } from "src/modules/organization/entities/organization.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

@Entity("scheduled_messages")
export class ScheduledMessages extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @Column({name:"to"})
    to:string;

    @ManyToOne(()=>GenerateMessage,generatedMessages=>generatedMessages.scheduledMessages)
    @JoinColumn({name:"generated_message_id",foreignKeyConstraintName:"generatedMessage-ScheduledMessages"})
    generatedMessage:GenerateMessage;

    @Column({name:"generated_message_id"})
    generatedMessageId:number;

    @ManyToOne(()=>Organizations)
    @JoinColumn({name:"organization_id",foreignKeyConstraintName:"organization-ScheduledMessages"})
    organization:Organizations;

    @Column({name:"organization_id"})
    organizationId:number;

    @Column({name:"timezone"})
    timezone:string;

    @Column({name:"status"})
    status:ScheduleStatus;

    @Column({name:"sending_from",type:"time"})
    sendingFrom:string;

    @Column({name:"sending_to",type:"time"})
    sendingTo:string;

    @Column({name:"sent_at",type:"timestamp",nullable:true})
    sentAt:Date;
}