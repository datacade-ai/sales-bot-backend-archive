import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Organization } from 'src/modules/organization/entities/organization.entity'; 
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { Persona } from '../../persona/entities/personas.entity'; 
import { Lead } from './leads.entity'; 
import { Channel } from './channel.entity'; 
import { BaseEntity } from 'src/entity-base/base.entity';

@Entity('lead_communication')
export class LeadCommunication extends BaseEntity {
  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => RecipientCompany)
  @JoinColumn({ name: 'recipient_company_id' })
  recipientCompany: RecipientCompany;
 
  @ManyToOne(() => Persona)
  @JoinColumn({ name: 'persona_id' })
  persona: Persona;

  @ManyToOne(() => Lead)
  @JoinColumn({ name: 'lead_id' })
  lead: Lead;

  @ManyToOne(() => Channel)
  @JoinColumn({ name: 'channel_id' })
  channel: Channel;

  @Column({ name: 'last_contacted', type: 'timestamp', nullable: true })
  lastContacted: Date;

  @Column({ name: 'is_incoming', type: 'boolean', default: false })
  isIncoming: boolean;
}
