import { Entity,Column, JoinColumn, OneToOne } from "typeorm";
import { BaseEntity } from "src/entity-base/base.entity";
import { Lead } from "./leads.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";

@Entity("lead_contact_history")
export class LeadContactHistory extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity  

    @OneToOne(() => Lead)
    @JoinColumn({name:'lead_id',foreignKeyConstraintName:'lead-leadContactHistory'})
    lead: Lead;

    @Column({type:'jsonb',name:'history'})
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    history: Record<string,any>;
}
