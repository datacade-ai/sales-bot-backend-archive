import {Entity, Column, PrimaryGeneratedColumn, CreateDateColumn,UpdateDateColumn} from 'typeorm';
import { CampaignEmailStatus } from '../dto/campaignEmailStatus.enum';

@Entity({name: 'campaign_emails'})
export class CamapaignEmails {
    @PrimaryGeneratedColumn()
    id: number

    @Column({name: 'campaign_id'})
    campaignId: number

    @Column({type: 'text'})
    body: string

    @Column()
    subject: string

    @Column({default: CampaignEmailStatus.PENDING})
    status: CampaignEmailStatus

    @CreateDateColumn({name: 'created_at'})
    createdAt: Date

    @UpdateDateColumn({name: 'updated_at'})
    updatedAt: Date
}