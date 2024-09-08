import { BaseEntity } from "src/entity-base/base.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { GenerateMessage } from "./generateMessage.entity";
import { FollowupStatus } from "../dto/followup-status .enum";
import { MailboxAccount } from "src/modules/mail/entities/mailboxAccount.entity";

@Entity({name:"followups"})
export class Followups extends BaseEntity {

    @ManyToOne(()=>GenerateMessage,generatedMessages=>generatedMessages.followups)
    @JoinColumn({name: "generated_message_id",foreignKeyConstraintName:"generatedMessage-Followups"})
    generatedMessage:GenerateMessage;
    
    @Column({name:"generated_message_id"})
    generatedMessageId:number;

    @Column({name:"followup_date",type:"timestamp",nullable:true})
    followupDate:Date;

    @Column({name:"status",default:FollowupStatus.PENDING})
    status:FollowupStatus;

    @Column({name:"body"})
    body:string;

    @Column({name:"subject",nullable:true})
    subject:string;

    @Column({name:"followup_number",default:1})
    followupNumber:number;

    @ManyToOne(()=>MailboxAccount)
    @JoinColumn({name:"mailbox_id",foreignKeyConstraintName:"mailbox-followup"})
    mailbox:MailboxAccount;

    @Column({name:"mailbox_id",nullable:true})
    mailboxId:number;
}