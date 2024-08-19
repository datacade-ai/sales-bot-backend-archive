import {
  Entity,
  Column,
  ManyToMany,
  PrimaryColumn,
  CreateDateColumn,
  UpdateDateColumn,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { OrganizationPayloadDto } from '../dto/organization-payload.dto';
import { User } from 'src/modules/home/redacted/user.entity';
import { BaseEntity } from 'src/entity-base/base.entity';
import { Organization } from 'src/modules/organization/entities/organization.entity';
import { Role } from './roles.entity';

@Entity({ name: 'user_organization' })
export class UserOrganization extends BaseEntity{

  @ManyToOne(() => User, (user) => user.organizations)
  @JoinColumn({ name: 'user_id' ,foreignKeyConstraintName: 'user-userOrganization' })
  user: User;

  @ManyToOne(() => Organization, (organization) => organization.users)
  @JoinColumn({ name: 'organization_id', foreignKeyConstraintName: 'organization-userOrganization' })
  organization: Organization;

  @ManyToOne(()=> Role)
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'role-userOrganization' })
  role: Role;
}
