import { BaseEntity } from "src/entity-base/base.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from "typeorm";
import { OrganizationLead } from "src/modules/lead-management/platform/entities/organizationLeads.entity";
import { BaseEmbeddedEntity } from "src/entity-base/base-embedded.entity";
import { ScheduledMail } from "src/modules/schedule-mail/entity/schedule-mail.entity";
import { LinkedinActions } from "src/modules/linkedin/entities/linkedin-actions.entity";

export enum ContentType{
    EMAIL = "email",
    FOLLOWUP = "followup",
    LINKEDIN_MESSAGE = "linkedin_message",
    LINKEDIN_FOLLOWUP = "linkedin_followup",
    LINKEDIN_CONNECTION_MESSAGE = "linkedin_connection_message",
    LINKEDIN_MANUAL_MESSAGE = "linkedin_manual_message",
}

export enum ContentStatus{
    PENDING = "pending",
    SENT = "sent",
    DISCARDED = "discarded",
    IN_WORKFLOW = "in_workflow"
}

@Entity()
export class ContentEntity extends BaseEntity{
    @Column(() => BaseEmbeddedEntity, { prefix: false } )
    baseColumn: BaseEmbeddedEntity

    @Column({nullable: true})
    subject:string;

    @Column()
    body:string;

    @Column()
    type:ContentType;

    @Column({default: ContentStatus.PENDING})
    status:ContentStatus;

    @Column({default: 0})
    order:number;

    @Column({name: "organization_lead_id"})
    organizationLeadId:number;

    @ManyToOne(() => OrganizationLead)
    @JoinColumn({name: "organization_lead_id"})
    organizationLead: OrganizationLead;

    @OneToOne(()=> ScheduledMail, scheduledMail => scheduledMail.content)
    scheduledMail: ScheduledMail;

    @OneToOne(()=> LinkedinActions, linkedinAction => linkedinAction.actionContent)
    linkedinAction: LinkedinActions;
}
