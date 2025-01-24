import { Entity,Column,JoinColumn, ManyToOne, OneToOne, OneToMany } from "typeorm";
import { Hosts } from "./mailHosts.enum";
import { Organizations } from "src/modules/organization/entities/organization.entity";
import { BaseEntity } from "src/entity-base/base.entity";
import { History } from "../gmail/entities/history.entity";
import { MailboxStatus } from "../dto/mailbox-status.dto";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
import { PlacementTest } from "src/modules/mailbox-health/entities/placemantTests.entity";
import { CampaignMailbox } from "src/modules/campaign-v2/entities/campaign-mailbox.entity";
import { CommunicationEntity } from "src/modules/communication/entity/communication.entity";

@Entity({name:"mailbox_account"})
export class MailboxAccount extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: '' } )
    baseColumn: BaseEmbeddedEntity

    @Column()
    email: string;

    @Column({name:"daily_capacity", default: 10})
    dailyCapacity: number;

    @Column()
    host: Hosts;

    @Column({name:"access_token"})
    accessToken: string;

    @Column({name:"access_token_expires",type:"timestamp"})
    accessTokenExpires: Date;

    @Column({name:"refresh_token"})
    refreshToken: string;

    @ManyToOne(() => Organizations)
    @JoinColumn({name: "organization_id", foreignKeyConstraintName: "organization-mailboxAccount"})
    organization: Organizations;

    @Column({name:"organization_id",nullable:true})
    organizationId: number;

    @OneToOne(()=> History, history => history.mailboxAccount)
    history: History;

    @Column({name:"health", default: "healthy"})
    health: string;

    @Column({name:"is_active", default: true})
    isActive: boolean;

    @Column({name:"signature", default: ""})
    signature: string;

    @Column({name:"status", default: MailboxStatus.ACTIVE})
    status: MailboxStatus;

    @Column({name:"last_placement_test_date", type:"timestamp", nullable:true})
    lastPlacementTestDate: Date;

    @OneToMany(()=> PlacementTest, placementTest => placementTest.mailboxAccount)
    placementTests: PlacementTest[];

    @Column({name:"is_dkim_verified", default: false})
    isDkimVerified: boolean;

    @Column({name:"is_spf_verified", default: false})
    isSpfVerified: boolean;

    @Column({name:"is_dmarc_verified", default: false})
    isDmarcVerified: boolean;

    @OneToMany(() => CampaignMailbox, campaignMailbox => campaignMailbox.mailbox)
    campaignMailboxes: CampaignMailbox[];

    @OneToMany(() => CommunicationEntity, communication => communication.mailbox)
    communications: CommunicationEntity[];
}