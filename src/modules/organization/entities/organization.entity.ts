import { BaseEntity } from 'src/entity-base/base.entity';
import {
  Entity,
  Column,
  ManyToMany,
  PrimaryColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { UserOrganization } from 'src/modules/roles/entities/userOrganization.entity';
import { MailboxAccount } from 'src/modules/mail/entities/mailboxAccount.entity';
@Entity()
export class Organization extends BaseEntity{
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

  @OneToMany(() => UserOrganization, (userOrganization) => userOrganization.organization)
  users: UserOrganization[];

  @OneToMany(()=>MailboxAccount,mailbox=>mailbox.organization)
  mailboxes:MailboxAccount[];
}
