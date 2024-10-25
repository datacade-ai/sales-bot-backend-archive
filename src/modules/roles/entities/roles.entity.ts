import { BaseEntity } from 'src/entity-base/base.entity';
import { UserInvite } from 'src/modules/home/redacted/user-invite.entity';
import {
  Entity,
  Column,
  OneToMany
} from 'typeorm';
import { BaseEmbeddedEntity } from 'src/entity-base/base-embedded.entity';

@Entity({ name: 'roles' })
export class Role extends BaseEntity{
  @Column(() => BaseEmbeddedEntity, { prefix: false } )
  baseColumn: BaseEmbeddedEntity

  @Column()
  name: string;

  @OneToMany(() => UserInvite, (userInvite) => userInvite.role)
  usersInvites: UserInvite[];
}
