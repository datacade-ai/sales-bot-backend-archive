import { BaseEntity } from "src/entity-base/base.entity";
import { Entity,Column, JoinColumn, OneToOne } from "typeorm";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
import { ContentEntity } from "src/modules/content/entities/content.entity";
import { ScheduleStatus } from "../enum/schedule-status.enum";

@Entity("scheduled_mail")
export class ScheduledMail extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @Column({name:"status"})
    status:ScheduleStatus;

    @Column({name:"timezone"})
    timezone:string;

    @Column({name:"sending_to"})
    sendingTo:string;

    @Column({name:"sent_at",type:"timestamp",nullable:true})
    sentAt:Date;

    @OneToOne(()=>ContentEntity)
    @JoinColumn({name:"content_id"})
    content:ContentEntity;

    @Column({name:"content_id"})
    contentId:number;
}
