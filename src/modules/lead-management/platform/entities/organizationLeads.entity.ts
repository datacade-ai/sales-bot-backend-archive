import { Entity, Column, ManyToOne, JoinColumn, Unique, OneToMany } from 'typeorm';
import { Organizations } from 'src/modules/organization/entities/organization.entity'; 
import { Lead } from './leads.entity'; 
import { BaseEntity } from 'src/entity-base/base.entity';
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { Campaign } from 'src/modules/campaign-v2/entities/campaigns.entity';
import { Persona } from 'src/modules/campaign-v2/entities/personas.entity';
import { LeadStatus } from 'src/modules/lead-management/platform/enum/lead-status.enum';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';
import { CommunicationEntity } from 'src/modules/communication/entity/communication.entity';
import { ContentEntity } from 'src/modules/content/entities/content.entity';

@Entity('organization_leads')
@Unique(['organization', 'lead', 'recipientCompany'])
export class OrganizationLead extends BaseEntity {

  @ManyToOne(() => Organizations)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'organization-OrganizationLead' })
  organization: Organizations;

  @Column({name:'organization_id',nullable:true})
  organizationId:number;

  @ManyToOne(() => Persona,persona=>persona.organizationLeads)
  @JoinColumn({name:"persona_id",foreignKeyConstraintName:"persona-OrganizationLead"})
  persona:Persona;

  @Column({name:"persona_id",nullable:true})
  personaId:number;

  @ManyToOne(() => Lead)
  @JoinColumn({ name: 'lead_id', foreignKeyConstraintName: 'lead-OrganizationLead' })
  lead: Lead;

  @Column({ name: 'lead_id', nullable: true })
  leadId: number;

  @ManyToOne(()=>RecipientCompany)
  @JoinColumn({name:'recipient_company_id',foreignKeyConstraintName:'recipientCompany-OrganizationLead'})
  recipientCompany:RecipientCompany;

  @Column({ name: 'recipient_company_id', nullable: true })
  recipientCompanyId: number;

  @Column({ name: 'talking_points', type: 'jsonb', nullable: true })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  talkingPoints: Record<string, any>;

  @Column({name:'is_discarded',type:'boolean',default:false})
  isDiscarded:boolean;

  @Column({name: 'reason_for_discard',type:'text',nullable:true})
  reasonForDiscard:string;

  @ManyToOne(()=>Campaign,campaign=>campaign.organizationLeads)
  @JoinColumn({name:'campaign_id',foreignKeyConstraintName:'campaign-OrganizationLead'})
  campaign:Campaign;

  @Column({name:'campaign_id',nullable:true})
  campaignId:number;

  @Column({name:'last_contacted_at',type:'timestamp',nullable:true})
  lastContactedAt:Date;

  @Column({name:'lead_status',type:'text',default:LeadStatus.NOT_CONTACTED})
  leadStatus:LeadStatus;

  @Column({name:'user_organization_id',nullable:true})
  userOrganizationId:number; // For pagination package

  @ManyToOne(()=>UserOrganizations)
  @JoinColumn({name:'user_organization_id'})
  userOrganization:UserOrganizations;

  @Column({ name:'is_read',type:'boolean',default:true })
  isRead:boolean;

  @OneToMany(()=>CommunicationEntity,communication=>communication.organizationLead)
  communications:CommunicationEntity[];

  @OneToMany(()=>ContentEntity,content=>content.organizationLead)
  contents:ContentEntity[];
}