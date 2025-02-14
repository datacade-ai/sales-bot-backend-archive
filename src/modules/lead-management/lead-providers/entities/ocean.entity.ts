import { BaseEntity } from "src/entity-base/base.entity";
import { Campaign } from "src/modules/campaign-v2/entities/campaigns.entity";
import { Column, Entity, JoinColumn, OneToOne } from "typeorm";

@Entity('ocean')
export class OceanEntity extends BaseEntity{
    @Column()
    totalAvailable:number;
    
    @Column()
    totalExtracted:number;
    
    @Column()
    campaignId:string;

    @JoinColumn({name:'campaignId'})
    @OneToOne(()=>Campaign)
    campaign:Campaign;
}