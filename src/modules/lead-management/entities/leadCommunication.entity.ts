import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Organizations } from 'src/modules/organization/entities/organization.entity'; 
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { Lead } from './leads.entity'; 
import { Channel } from './channel.entity'; 
import { BaseEntity } from 'src/entity-base/base.entity';
import { OrganizationLead } from './organizationLeads.entity';

export enum ChannelsEnum{
  EMAIL="email",
  WHATSAPP="whatsapp",
  LINKEDIN="linkedin",
}

@Entity('lead_communication')
export class LeadCommunication extends BaseEntity {

  @ManyToOne(() => OrganizationLead)
  @JoinColumn({ name: 'organization_lead_id',foreignKeyConstraintName:"organizationLead-leadCommunication" })
  organizationLead: OrganizationLead;

  @Column({name:"organization_lead_id"})
  organizationLeadId:number;

  @ManyToOne(() => RecipientCompany)
  @JoinColumn({ name: 'recipient_company_id',foreignKeyConstraintName:"recipientCompany-leadCommunication" })
  recipientCompany: RecipientCompany;

  @Column({name:"recipient_company_id"})
  recipientCompanyId:number;

  @Column({name:"channel",type:"varchar",default:ChannelsEnum.EMAIL})
  channel:ChannelsEnum;

  @Column({ name: 'is_incoming', type: 'boolean', default: false })
  isIncoming: boolean;
}
