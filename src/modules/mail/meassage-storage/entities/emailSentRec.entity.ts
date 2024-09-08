import { BaseEntity } from 'src/entity-base/base.entity';
import {Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, JoinColumn, ManyToOne} from 'typeorm';
import { EmailThreads } from './emailThread.entity';

@Entity({name: 'email_thread_communications'})
export class EmailThreadCommunication extends BaseEntity {
    @Column({name: 'message_id'})
    messageId: string;

    @JoinColumn({name: 'thread_id',referencedColumnName: 'threadId'})
    @ManyToOne(() => EmailThreads, {eager: true})
    thread: EmailThreads;

    @Column({name: 'thread_id',nullable:true})
    threadId: string;

    @Column({name: 'is_incoming',default: false})
    isIncoming: boolean;

    @Column({nullable: true,name: 's3_location'})
    s3Location: string;

    @Column({name: 'body',type: 'text',nullable: true})
    body: string;
}