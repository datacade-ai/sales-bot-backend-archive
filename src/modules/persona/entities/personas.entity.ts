import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { Organization } from 'src/modules/organization/entities/organization.entity'; 
import { MailboxAccount } from 'src/modules/mail/entities/mailboxAccount.entity'; 
import { BaseEntity } from 'src/entity-base/base.entity';

@Entity('persona')
export class Persona extends BaseEntity{
  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'signature', type: 'text', nullable: true })
  signature: string;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organization_id',foreignKeyConstraintName: 'organization-persona' })
  organization: Organization;

  @Column({ name: 'first_name', type: 'varchar', length: 255 })
  firstName: string;

  @Column({ name: 'last_name', type: 'varchar', length: 255 })
  lastName: string;

  @OneToMany(() => MailboxAccount, (mailbox) => mailbox.persona)
  mailboxes: MailboxAccount[];
}
