import { Mailbox } from 'mimetext';
import { BaseEntity } from 'src/entity-base/base.entity';
import { ClassificationType } from 'src/modules/ai-communication/enum/classfication-type.enum';
import { OrganizationLead } from 'src/modules/lead-management/entities/organizationLeads.entity';
import { LinkedinAccount } from 'src/modules/linkedin/entities/linkedin-account.entity';
import { NodeType } from 'src/modules/workflow-management/dto/create-workflow.dto';
import { Entity, Column, JoinColumn, ManyToOne } from 'typeorm';

interface CommunicationMetadata {
    messageId: string;
    threadId?: string;
}

@Entity('communications')
export class Communication extends BaseEntity {
    @ManyToOne(() => OrganizationLead)
    @JoinColumn({ name: 'organization_lead_id' })
    organizationLead: OrganizationLead;

    @Column({ name: 'organization_lead_id' })
    organizationLeadId: number;

    @ManyToOne(() => Mailbox)
    @JoinColumn({ name: 'mailbox_id' })
    mailbox: Mailbox;

    @Column({ name: 'mailbox_id' , nullable: true })
    mailboxId: number;

    @ManyToOne(() => LinkedinAccount)
    @JoinColumn({ name: 'linkedin_account_id' })
    linkedinAccount: LinkedinAccount;

    @Column({ name: 'linkedin_account_id' , nullable: true })
    linkedinAccountId: number;

    @Column({ name: 'subject' , nullable: true })
    subject: string;

    @Column({ name: 'content' })
    body: string;

    @Column({name: 'classification_type', default: ClassificationType.NO_RESPONSE, type:"text" })
    classificationType: ClassificationType;

    @Column({name: 'is_incoming', default: false})
    isIncoming: boolean;

    @Column({ type: 'text'})
    type: NodeType;

    @Column({ name:'reference_id' , type:'jsonb' })
    metadata: CommunicationMetadata;
}


