import { Entity,Column, JoinColumn, OneToOne } from "typeorm";
import { GenerateMessage } from "./generateMessage.entity";
import { ScheduleStatus } from "../dto/scheduleStatus.enum";
import { BaseEntity } from "src/entity-base/base.entity";
import { Col } from "sequelize/types/utils";

@Entity()
export class SendingSchedule extends BaseEntity{
    
    @OneToOne(()=>GenerateMessage)
    @JoinColumn({name: 'generated_message_id',foreignKeyConstraintName:"generatedMessage-SendingSchedule"})
    generatedMessage:GenerateMessage;

    @Column({name: 'scheduled_time',type: 'timestamp', nullable: false})
    scheduledTime:Date;

    @Column({name: 'sent_time',type: 'timestamp', nullable: true})
    sentTime:Date;

    @Column({name: 'status',type: 'varchar', nullable: false,default:ScheduleStatus.SCHEDULED})
    status:ScheduleStatus;
}