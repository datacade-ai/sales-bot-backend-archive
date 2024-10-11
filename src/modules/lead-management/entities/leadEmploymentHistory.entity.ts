import { Entity, Column, OneToOne, JoinColumn } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";
import { Lead } from "./leads.entity";

@Entity("lead_employment_history")
export class LeadEmploymentHistory extends BaseEntity {

    @OneToOne(() => Lead)
    @JoinColumn({name:'lead_id', foreignKeyConstraintName:'lead-leadEmploymentHistory'})
    lead: Lead;

    @Column({type:'jsonb', name:'employment'})
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    history: Record<string, any>[];
}
