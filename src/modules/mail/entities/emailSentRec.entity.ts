import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn} from 'typeorm';

@Entity({name: 'sent_received_emails'})
export class EmailSentRec {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({name: 'message_id'})
    messageId: string;

    @Column({name: 'thread_id'})
    threadId: string;

    @Column({nullable: true,name: 's3_location'})
    s3Location: string;
}