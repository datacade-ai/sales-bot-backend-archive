import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from "typeorm";
import { Campaign } from "./campaigns.entity";
import { BaseEntity } from "src/entity-base/base.entity";

@Entity()
export class CampaignSettings extends BaseEntity{
    @OneToOne(() => Campaign, campaign => campaign.campaignSettings)
    @JoinColumn({ name: 'campaign_id',foreignKeyConstraintName: 'campaign-campaignSettings'})
    campaign: Campaign;

    @Column({ type: 'time',name: 'allow_sending_from' })
    private _allowSendingFrom: string;

    @Column({ type: 'time',name: 'allow_sending_to' })
    private _allowSendingTo: string;
    
    get allowSendingFrom(): Date {
        const [hour, minute] = this._allowSendingFrom.split(':');
        const date = new Date();
        date.setHours(parseInt(hour), parseInt(minute));
        return date;
    }

    get allowSendingTo(): Date {
        const [hour, minute] = this._allowSendingTo.split(':');
        const date = new Date();
        date.setHours(parseInt(hour), parseInt(minute));
        return date;
    }
}
