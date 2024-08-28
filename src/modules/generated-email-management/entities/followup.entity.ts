import { BaseEntity } from "src/entity-base/base.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { GenerateMessage } from "./generateMessage.entity";
import { FollowupStatus } from "../dto/followup-status .enum";

@Entity({name:"followups"})
export class Followups extends BaseEntity {

    @ManyToOne(()=>GenerateMessage,generatedMessages=>generatedMessages.followups)
    @JoinColumn({name: "generated_message_id",foreignKeyConstraintName:"generatedMessage-Followups"})
    generatedMessage:GenerateMessage;
    
    @Column({name:"generated_message_id"})
    generatedMessageId:number;

    @Column({name:"followup_date",type:"timestamp"})
    followupDate:Date;

    @Column({name:"status",default:FollowupStatus.SCHEDULED})
    status:FollowupStatus;

    @Column({name:"body"})
    body:string;

    @Column({name:"subject"})
    subject:string;

    @Column({name:"followup_number",default:1})
    followupNumber:number;
}