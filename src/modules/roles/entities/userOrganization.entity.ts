import {
  Entity,
  Column,
  ManyToMany,
  PrimaryColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrganizationPayloadDto } from '../dto/organization-payload.dto';

@Entity({ name: 'user_organization' })
export class UserOrganization {
  @PrimaryColumn({ type: 'int', generated: true })
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'organization_id' })
  organizationId: number;

  @Column({ name: 'created_by' })
  createdBy: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column()
  roleId: number;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;

  toJSON(): OrganizationPayloadDto {
    return {
      organizationId: this.organizationId,
      role: this.roleId
    };
  }
}
