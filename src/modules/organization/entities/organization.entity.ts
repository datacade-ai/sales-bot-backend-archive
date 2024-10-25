import { BaseEntity } from 'src/entity-base/base.entity';
import {
  Entity,
  Column,
  OneToMany,
} from 'typeorm';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';
import { MailboxAccount } from 'src/modules/mail/entities/mailboxAccount.entity';
import { UserInvite } from 'src/modules/home/redacted/user-invite.entity';
import { BaseEmbeddedEntity } from 'src/entity-base/base-embedded.entity';

@Entity({name:'organization'})
export class Organizations extends BaseEntity{
  @Column(() => BaseEmbeddedEntity, { prefix: false } )
  baseColumn: BaseEmbeddedEntity

  @Column()
  name: string;

  @Column({ name: 'legal_name' })
  legalName: string;

  @Column()
  domain: string;

  @Column()
  country: string;

  @Column({name:'zip_code'})
  zipCode: string;

  @Column()
  description: string;

  @Column({ nullable: true })
  linkedin: string;

  @Column({ name: 'company_size' })
  companySize: string;

  @Column()
  revenue: string;

  @Column({name: 'current_owner'})
  currentOwner: number;

  @OneToMany(() => UserOrganizations, (userOrganization) => userOrganization.organization)
  users: UserOrganizations[];

  @OneToMany(() => UserInvite, (userInvite) => userInvite.organization)
  userInvites: UserInvite[];

  @OneToMany(()=>MailboxAccount,mailbox=>mailbox.organization)
  mailboxes:MailboxAccount[];
}
