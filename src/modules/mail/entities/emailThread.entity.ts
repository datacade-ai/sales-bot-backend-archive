import { Column,Entity,PrimaryGeneratedColumn, CreateDateColumn,UpdateDateColumn } from "typeorm";

@Entity({name: 'email_threads'})
export class EmailThreads {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'campaign_email_id', nullable: true})
    campaignEmailId: number;

    @Column({name: 'thread_id'})
    threadId: string;

    @Column({name: 'mailbox_account_id'})
    mailboxAccountId: number;

    @Column({name: 'sent_to', nullable: true})
    sentTo: string;

    @CreateDateColumn({name: 'created_at'})
    createdAt: Date;

    @UpdateDateColumn({name: 'updated_at'})
    updatedAt: Date;
}