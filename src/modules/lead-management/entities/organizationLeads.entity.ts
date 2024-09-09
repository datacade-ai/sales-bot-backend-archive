import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Organizations } from '../../organization/entities/organization.entity'; 
import { Lead } from './leads.entity'; 
import { BaseEntity } from 'src/entity-base/base.entity';
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';

@Entity('organization_leads')
export class OrganizationLead extends BaseEntity {

  @ManyToOne(() => Organizations)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'organization-OrganizationLead' })
  organization: Organizations;

  @Column({name:'organization_id',nullable:true})
  organizationId:string;

  @ManyToOne(() => Lead)
  @JoinColumn({ name: 'lead_id', foreignKeyConstraintName: 'lead-OrganizationLead' })
  lead: Lead;

  @ManyToOne(()=>RecipientCompany)
  @JoinColumn({name:'recipient_company_id',foreignKeyConstraintName:'recipientCompany-OrganizationLead'})
  recipientCompany:RecipientCompany;

  @Column({ name: 'talking_points', type: 'jsonb', nullable: true })
  talkingPoints: Record<string, any>;
}
