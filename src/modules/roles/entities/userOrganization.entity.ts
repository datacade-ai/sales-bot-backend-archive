import {
  Entity,
  JoinColumn,
  ManyToOne,
  Column,
  OneToMany
} from 'typeorm';
import { Users } from 'src/modules/home/redacted/user.entity';
import { BaseEntity } from 'src/entity-base/base.entity';
import { Organizations } from 'src/modules/organization/entities/organization.entity';
import { Role } from './roles.entity';
import { Campaign } from 'src/modules/campaign-v2/entities/campaigns.entity';
import { BaseEmbeddedEntity } from 'src/entity-base/base-embedded.entity';

@Entity({ name: 'user_organization' })
export class UserOrganizations extends BaseEntity{
  @Column(() => BaseEmbeddedEntity, { prefix: false } )
  baseColumn: BaseEmbeddedEntity

  @ManyToOne(() => Users, (user) => user.organizations)
  @JoinColumn({ name: 'user_id' ,foreignKeyConstraintName: 'user-userOrganization' })
  user: Users;

  @Column({ name:'user_id',nullable:true})
  userId?:number;

  @ManyToOne(() => Organizations, (organization) => organization.users)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'organization-userOrganization' })
  organization: Organizations;

  @Column({name:'organization_id',nullable:true})
  organizationId:number;

  @ManyToOne(()=> Role)
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'role-userOrganization' })
  role: Role;

  @OneToMany(()=>Campaign,campaign=>campaign.baseColumn.userOrganization)
  campaigns:Campaign[];

  @Column({name:"is_whatsapp_enabled",default:false})
  isWhatsappEnabled:boolean;

  @Column({name:"whatsapp_phone_number",nullable:true})
  whatsappPhoneNumber:string;
}

