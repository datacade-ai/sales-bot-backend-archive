import { Entity,Column,PrimaryGeneratedColumn,CreateDateColumn,UpdateDateColumn, JoinColumn, ManyToOne, OneToOne } from "typeorm";
import { Hosts } from "./mailHosts.enum";
import { Organization } from "src/modules/organization/entities/organization.entity";
import { Persona } from "src/modules/persona/entities/personas.entity";
import { BaseEntity } from "src/entity-base/base.entity";
import { History } from "../gmail/entities/history.entity";

@Entity({name:"mailbox_account"})
export class MailboxAccount extends BaseEntity {
    @Column()
    email: string;

    @Column({name:"daily_capacity", default: 10})
    dailyCapacity: number;

    @Column()
    host: Hosts;

    @Column({name:"access_token"})
    accessToken: string;

    @Column({name:"access_token_expires",type:"timestamp"})
    accessTokenExpires: Date;

    @Column({name:"refresh_token"})
    refreshToken: string;

    @ManyToOne(() => Organization)
    @JoinColumn({name: "organization_id", foreignKeyConstraintName: "organization-mailboxAccount"})
    organization: Organization;

    @ManyToOne(() => Persona)
    @JoinColumn({name:"persona_id", foreignKeyConstraintName: "persona-mailboxAccount"})
    persona: Persona;

    @OneToOne(()=> History, history => history.mailboxAccount)
    history: History;
}