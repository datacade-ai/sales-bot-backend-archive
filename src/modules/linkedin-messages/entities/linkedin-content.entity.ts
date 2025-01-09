import { Entity, Column, JoinColumn, ManyToOne } from "typeorm";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
import { BaseEntity } from "src/entity-base/base.entity";
import { OrganizationLead } from "src/modules/lead-management/entities/organizationLeads.entity";

export enum LinkedinTypes {
    LINKEDIN_MESSAGE = "linkedin_message",
    LINKEDIN_FOLLOWUP = "linkedin_followup",
    LINKEDIN_CONNECTION_MESSAGE = "linkedin_connection_message"
}

export enum LinkedinContentStatus {
    PENDING = "pending",
    SENT = "sent",
    CANCELLED = "cancelled"
}

@Entity("linkedin_content")
export class LinkedinContent extends BaseEntity {
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @ManyToOne(() => OrganizationLead)
    @JoinColumn({name: "organization_lead_id", foreignKeyConstraintName: "organizationLead-linkedinContent"})
    organizationLead: OrganizationLead;

    @Column({name:"organization_lead_id"})
    organizationLeadId: number;

    @Column()
    type: LinkedinTypes;

    @Column()
    body: string;

    @Column({nullable:true})
    subject: string;

    @Column({type:"int",default: 0})
    version: number;

    @Column({name:"is_current",type:"bool",default: true})
    isCurrent: boolean;

    @Column({name:"parent_message_id",nullable:true})
    parentMessageId: number;

    @Column({name:"is_discarded",type:"bool",default: false})
    isDiscarded: boolean;

    @Column({name:"status",default: LinkedinContentStatus.PENDING})
    status: LinkedinContentStatus;

    @Column({name:"order",type:"int",default: 0})
    order: number;
}