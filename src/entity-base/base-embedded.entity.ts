import { UserOrganizations } from "src/modules/roles/entities/userOrganization.entity";
import {  JoinColumn, Column, ManyToOne } from "typeorm";

export class BaseEmbeddedEntity {
    @ManyToOne(() => UserOrganizations)
    @JoinColumn({ name: 'user_organization_id' })
    userOrganization?: UserOrganizations;

    @Column({ name: 'user_organization_id', nullable: true  })
    userOrganizationId?: number;
}