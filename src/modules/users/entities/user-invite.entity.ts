import { Entity, Column, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../../../entity-base/base.entity';
import { Organizations } from 'src/modules/organization/entities/organization.entity';
import { Role } from 'src/modules/roles/entities/roles.entity';

@Entity('user_invite')
@Unique('UQ_user_invite_email', ['email'])
@Unique('UQ_user_invite_token', ['inviteToken'])
export class UserInvite extends BaseEntity {
  
  @Column({ name: 'first_name', nullable: true, type: 'text' })
  firstName: string;

  @Column({ name: 'user_linkedin_url', nullable: true, type: 'text' })
  userLinkedinUrl: string;

  @Column({ name: 'user_designation', nullable: true, type: 'text' })
  designation: string;

  @Column({ name: 'phone', nullable: true, type: 'text' })
  phone: string;

  @Column({ name: 'organization_name', nullable: true, type: 'text' })
  organizationName: string;

  @Column({ name: 'organization_logo_url', nullable: true, type: 'text' })
  organizationLogoUrl: string;

  @Column({ name: 'domain', nullable: true, type: 'text' })
  domain: string;

  @Column({ name: 'country', nullable: true, type: 'text' })
  country: string;

  @Column({ name: 'zip_code', nullable: true, type: 'text' })
  zipCode: string;

  @Column({ name: 'description', nullable: true, type: 'text' })
  description: string;

  @Column({ name: 'organization_linkedin_url', nullable: true, type: 'text' })
  organizationLinkedinUrl: string;

  @Column({ name: 'company_size', nullable: true, type: 'int' })
  companySize: number;

  @Column({ name: 'revenue', nullable: true, type: 'decimal', precision: 15, scale: 2 })
  revenue: number | null;

  @Column({ name: 'email', type: 'text' })
  email: string;

  @ManyToOne(() => Organizations, (organization) => organization.userInvites)
  @JoinColumn({ 
    name: 'organization_id', 
    foreignKeyConstraintName: 'fk_user_invite_organization' 
  })
  organization: Organizations;

  @Column({ name: 'organization_id', nullable: true, type: 'int' })
  organizationId: number;

  @ManyToOne(() => Role, (role) => role.usersInvites)
  @JoinColumn({ 
    name: 'role_id', 
    foreignKeyConstraintName: 'fk_user_invite_role' 
  })
  role: Role;

  @Column({ name: 'role_id', type: 'int' })
  roleId: number;

  @Column({ name: 'invite_token', type: 'text' })
  inviteToken: string;

  @Column({ name: 'user_photo_url', nullable: true, type: 'text' })
  userPhotoUrl: string;
}
