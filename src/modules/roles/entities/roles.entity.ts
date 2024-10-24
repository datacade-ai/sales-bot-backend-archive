import { BaseEntity } from 'src/entity-base/base.entity';
import { UserInvite } from 'src/modules/home/redacted/user-invite.entity';
import {
  Entity,
  Column,
  OneToMany
} from 'typeorm';

@Entity({ name: 'roles' })
export class Role extends BaseEntity{
  @Column()
  name: string;

  @OneToMany(() => UserInvite, (userInvite) => userInvite.role)
  usersInvites: UserInvite[];
}
