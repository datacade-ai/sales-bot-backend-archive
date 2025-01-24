import { Column, Entity,JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { BaseEntity } from 'src/entity-base/base.entity';
import { Organizations } from "src/modules/organization/entities/organization.entity";
import { UserOrganizations } from "src/modules/roles/entities/userOrganization.entity";
import { LinkedinActions } from "./linkedin-actions.entity";
import { LinkedinCampaign } from "./linkedin-campaign.entity";
export class BrowserContextDto {
    viewport?: {
        width: number;
        height: number;
    };

    screen?: {
        width: number;
        height: number;
    };

    userAgent: string;

    deviceScaleFactor?: number;

    isMobile?: boolean;

    hasTouch?: boolean;

    locale?: string;

    timezoneId?: string;

    geolocation?: {
        latitude: number;
        longitude: number;
    };

    permissions?: string[];

    colorScheme?: string;

    reducedMotion?: string;
}


@Entity("linkedin_accounts")
export class LinkedinAccount extends BaseEntity {
    @Column({ name: "li_at_cookie" })
    liAtCookie: string;

    @ManyToOne(() => Organizations)
    @JoinColumn({ name: "organization_id" })
    organization: Organizations;

    @Column({ name: "organization_id" })
    organizationId: number;

    @ManyToOne(() => UserOrganizations)
    @JoinColumn({ name: "user_organization_id" })
    userOrganization: UserOrganizations;

    @Column({ name: "user_organization_id" })
    userOrganizationId: number;

    @Column({ name: "browser_context", type: "jsonb" })
    browserContext: BrowserContextDto;

    @Column({ name: "is_active", default: true })
    isActive: boolean;

    @Column({ name: "daily_connection_capacity", default: 20 })
    dailyConnectionCapacity: number;

    @Column({ name: "daily_message_capacity", default: 20 })
    dailyMessageCapacity: number;

    @OneToMany(() => LinkedinActions, (action) => action.linkedinAccount)
    linkedinActions: LinkedinActions[];

    @Column({name:"is_disconnected", default: false})
    isDisconnected: boolean;

    @OneToMany(() => LinkedinCampaign, linkedinCampaign => linkedinCampaign.linkedinAccount)
    campaigns: LinkedinCampaign[];
    
    @Column({name:"unique_id"})
    uniqueId: string;

    @Column({name:"image_url", nullable: true })
    imageUrl: string;

    @Column({name:"name", nullable: true })
    name: string;
}


