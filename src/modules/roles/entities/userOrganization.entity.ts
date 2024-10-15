import {
  Entity,
  JoinColumn,
  ManyToOne,
  Column
} from 'typeorm';
import { User } from 'src/modules/home/redacted/user.entity';
import { BaseEntity } from 'src/entity-base/base.entity';
import { Organizations } from 'src/modules/organization/entities/organization.entity';
import { Role } from './roles.entity';

@Entity({ name: 'user_organization' })
export class UserOrganizations extends BaseEntity{

  @ManyToOne(() => User, (user) => user.organizations)
  @JoinColumn({ name: 'user_id' ,foreignKeyConstraintName: 'user-userOrganization' })
  user: User;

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
}
