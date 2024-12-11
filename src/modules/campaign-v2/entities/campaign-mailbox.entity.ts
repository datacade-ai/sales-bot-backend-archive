import { Entity,ManyToOne, JoinColumn, Column } from 'typeorm';
import { Campaign } from './campaigns.entity';
import { MailboxAccount } from 'src/modules/mail/entities/mailboxAccount.entity';
import { BaseEntity } from 'src/entity-base/base.entity';

@Entity('campaign_mailbox')
export class CampaignMailbox extends BaseEntity {
  @Column({name:"campaign_id" })
  campaignId: number;

  @ManyToOne(() => Campaign, campaign => campaign.campaignMailboxes )
  @JoinColumn({ name: 'campaign_id' , foreignKeyConstraintName:"fk_campaign_mailbox_campaign"})
  campaign: Campaign;

  @Column({name:"mailbox_id"})
  mailboxId: number;    

  @ManyToOne(() => MailboxAccount, mailbox => mailbox.campaignMailboxes)
  @JoinColumn({ name: 'mailbox_id' , foreignKeyConstraintName:"fk_campaign_mailbox_mailbox"})
  mailbox: MailboxAccount;
}
