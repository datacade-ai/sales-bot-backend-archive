import { BaseEntity } from "src/entity-base/base.entity";
import { Column, Entity, JoinColumn, OneToOne } from "typeorm";
import { Campaign } from "./campaigns.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

class EmployeeRange {
    minimum: number;
    maximum: number;
}

@Entity("campaigns_search_params")
export class SearchParameters extends BaseEntity {
    @Column(() => BaseEmbeddedEntity , { prefix: ''})
    baseColumn: BaseEmbeddedEntity

    @OneToOne(() => Campaign, campaign => campaign.searchParameters)
    @JoinColumn({ name: "campaign_id",foreignKeyConstraintName: 'campaign-searchParams'})
    campaign: Campaign;

    @Column({name: 'keywords',type: 'text', array: true})
    keywords: string[];

    @Column({name: 'locations',type: 'text', array: true})
    locations: string[];

    @Column({name: 'lead_per_company',type: 'int',default: 2})
    leadPerCompany: number;

    @Column({name: 'employee_number_range',type: 'jsonb'})
    numEmployeesRange: EmployeeRange;
}