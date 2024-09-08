import {
  Entity,
  Column,
  OneToMany,
} from 'typeorm';
import { PayloadDto } from '../../../guards/dto/payload.dto';
import { BaseEntity } from 'src/entity-base/base.entity';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';

@Entity()
export class User extends BaseEntity {
  @Column({})
  name: string;

  @Column({})
  email: string;

  @Column({})
  designation: string;

  @Column({})
  department: string;

  @Column({})
  linkedin: string;

  @Column({})
  phone: string;

  @Column({})
  password: string;

  @OneToMany(() => UserOrganizations, (userOrganization) => userOrganization.user)
  organizations: UserOrganizations[];

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      designation: this.designation,
      department: this.department,
      linkedin: this.linkedin,
      phone: this.phone,
      userOrganizationId: this.organizations,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
