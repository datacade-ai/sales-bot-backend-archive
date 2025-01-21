// import { BaseEntity } from "src/entity-base/base.entity";
// import { Entity,Column, JoinColumn, ManyToOne, OneToOne } from "typeorm";
// import { ScheduleStatus } from "../dto/scheduleStatus.enum";
// import { Organizations } from "src/modules/organization/entities/organization.entity";
// import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
// import { ContentEntity } from "src/modules/content/entities/content.entity";

// @Entity("scheduled_messages")
// export class ScheduledMessages extends BaseEntity {
//     @Column(() => BaseEmbeddedEntity, { prefix: false } )
//     baseColumn: BaseEmbeddedEntity

//     @Column({name:"to"})
//     to:string;

//     @Column({name:"generated_message_id"})
//     generatedMessageId:number;

//     @ManyToOne(()=>Organizations)
//     @JoinColumn({name:"organization_id",foreignKeyConstraintName:"organization-ScheduledMessages"})
//     organization:Organizations;

//     @Column({name:"organization_id"})
//     organizationId:number;

//     @Column({name:"timezone"})
//     timezone:string;

//     @Column({name:"status"})
//     status:ScheduleStatus;

//     @Column({name:"sending_from",type:"time"})
//     sendingFrom:string;

//     @Column({name:"sending_to",type:"time"})
//     sendingTo:string;

//     @Column({name:"sent_at",type:"timestamp",nullable:true})
//     sentAt:Date;

//     @OneToOne(()=>ContentEntity)
//     @JoinColumn({name:"content_id"})
//     content:ContentEntity;

//     @Column({name:"content_id"})
//     contentId:number;
// }
