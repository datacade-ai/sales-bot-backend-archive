import { Entity, Column, OneToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";
import { Lead } from "./leads.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

@Entity("lead_employment_history")
export class LeadEmploymentHistory extends BaseEntity {

    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @OneToOne(() => Lead)
    @JoinColumn({name:'lead_id', foreignKeyConstraintName:'lead-leadEmploymentHistory'})
    lead: Lead;

    @Column({type:'jsonb', name:'employment'})
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    history: Record<string, any>[];
}
