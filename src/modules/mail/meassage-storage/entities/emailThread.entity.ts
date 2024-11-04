import { BaseEntity } from "src/entity-base/base.entity";
import { GenerateMessage } from "src/modules/generated-email-management/entities/generateMessage.entity";
import { Column,Entity,JoinColumn, OneToOne, ManyToOne } from "typeorm";
import { MailboxAccount } from "../../entities/mailboxAccount.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
import { ClassificationType } from "src/modules/ai-communication/enum/classfication-type.enum";

@Entity({name: 'email_threads'})
export class EmailThreads extends BaseEntity{
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @OneToOne(()=>GenerateMessage)
    @JoinColumn({name: 'generated_message_id',foreignKeyConstraintName:"generatedMessage-EmailThreads"})
    generatedMessage: GenerateMessage;

    //TODO: make this column not nullable
    @Column({name: 'generated_message_id', nullable: true })
    generatedMessageId: number;

    @Column({name: 'thread_id',unique:true})
    threadId: string;

    @ManyToOne(()=>MailboxAccount)
    @JoinColumn({name: 'mailbox_account_id',foreignKeyConstraintName:"mailboxAccount-EmailThreads"})
    mailboxAccount: MailboxAccount;

    @Column({name: 'mailbox_account_id', nullable: true})
    mailboxAccountId: number;

    @Column({name: 'sent_to', nullable: true})
    sentTo: string;

    @Column({ name: "last_interacted_at", nullable: true})
    lastInteractedAt: Date;

    @Column({name: 'is_read', default: false})
    isRead: boolean;

    @Column({name: 'classification_type', default: ClassificationType.NO_RESPONSE, type:"text"})
    classificationType: ClassificationType;
}