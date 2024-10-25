import { BaseEntity } from "src/entity-base/base.entity";
import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { GenerateMessage } from "./generateMessage.entity";
import { FollowupStatus } from "../dto/followup-status .enum";
import { MailboxAccount } from "src/modules/mail/entities/mailboxAccount.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

@Entity({name:"followups"})
export class Followups extends BaseEntity {     
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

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

    @Column({name:"is_current",default:true})
    isCurrent:boolean;

    @Column({name:"version",default:0})
    version:number;

    @ManyToOne(()=>Followups)
    @JoinColumn({name:"parent_id",foreignKeyConstraintName:"followup-parent"})
    parent:Followups;

    @Column({name:"parent_id",nullable:true})
    parentId:number;
}