import {
    Entity,
    Column,
    JoinColumn,
    OneToMany,
    OneToOne,
    ManyToOne,
  } from 'typeorm';
import { BaseEntity } from 'src/entity-base/base.entity';
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { LeadEducationHistory } from './leadEducationHistory.entity';
import { LeadEmploymentHistory } from './leadEmploymentHistory.entity';
// import { GenerateMessage } from 'src/modules/generated-email-management/entities/generateMessage.entity';
import { OrganizationLead } from './organizationLeads.entity';
import { BaseEmbeddedEntity } from 'src/entity-base/base-embedded.entity';
import { LeadSource } from 'src/modules/campaign-v2/enum/lead-source';

@Entity("leads")
export class Lead extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @Column({ type: 'varchar',name:'reference_id',unique:true , nullable:true })
    referenceId: string;
    
    @Column({ type: 'varchar',name:'first_name'})
    firstName: string;

    @Column({ type: 'varchar',name:'last_name'})
    lastName: string;

    @Column({ type: 'varchar',name:'linkedin_url',nullable:true})
    linkedinURL: string;

    @Column({ type: 'varchar',name:'title',nullable:true })
    title: string;

    @Column({ type: 'varchar',name:'photo_url',nullable:true})
    photoURL: string;

    @Column({ type: 'varchar',name:'twitter_url',nullable:true})
    twitterURL: string;

    @Column({ type: 'varchar',name:'github_url',nullable:true})
    githubURL: string;

    @Column({ type: 'varchar',name:'facebook_url',nullable:true})
    facebookURL: string;

    @Column({ type: 'varchar',name:'headline',nullable:true})
    headline: string;

    @Column({ type: 'varchar',name:'email'})
    email: string;

    @Column({ type: 'varchar',name:'state',nullable:true})
    state: string;

    @Column({ type: 'varchar',name:'city',nullable:true})
    city: string;

    @Column({ type: 'varchar',name:'country',nullable:true})
    country: string;

    @Column({ type: 'varchar',name:'phone_numbers',nullable:true, array: true })
    phoneNumbers: string[];

    @ManyToOne(() => RecipientCompany)
    @JoinColumn({name: 'lead_recipient_company_id', foreignKeyConstraintName: 'lead-RecipientCompany'})
    recipientCompany: RecipientCompany;

    @OneToOne(() => LeadEducationHistory,lead => lead.lead)
    leadEducationHistory: LeadEducationHistory;

    @OneToOne(() => LeadEmploymentHistory,lead => lead.lead)
    leadEmploymentHistory: LeadEmploymentHistory;

    // @OneToMany(() => GenerateMessage, generateMessage => generateMessage.lead)
    // generateMessages: GenerateMessage[];

    @OneToMany(() => OrganizationLead, organizationLead => organizationLead.lead)
    organizationLeads: OrganizationLead[];

    @Column({ type: 'text',name:'mx_records',nullable:true, array: true })
    mxRecords: string[];

    @Column({ type: 'text',name:'smtp_provider',nullable:true})
    smtpProvider:string;

    @Column({ type: 'text',name:'domain',nullable:true})
    domain:string;

    @Column({ type: 'text',name:'lead_source',nullable:true , default:LeadSource.LEAD_DATABASE })
    leadSource: LeadSource;
}
