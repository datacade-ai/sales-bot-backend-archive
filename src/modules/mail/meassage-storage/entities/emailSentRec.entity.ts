import { BaseEntity } from 'src/entity-base/base.entity';
import {Entity, Column, JoinColumn, ManyToOne} from 'typeorm';
import { EmailThreads } from './emailThread.entity';
import { BaseEmbeddedEntity } from 'src/entity-base/base-embedded.entity';
import { ClassificationType } from 'src/modules/ai-communication/enum/classfication-type.enum';

@Entity({name: 'email_thread_communications'})
export class EmailThreadCommunication extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @Column({ name: 'message_id' , unique: true })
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

    @Column({name: 'classification_type', default: ClassificationType.NO_RESPONSE, type:"text"})
    classificationType: ClassificationType;
}