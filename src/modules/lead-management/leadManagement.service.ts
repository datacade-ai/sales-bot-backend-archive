import {Injectable, Inject} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { OrganizationLead } from "./entities/organizationLeads.entity";
import { Repository } from "typeorm";

@Injectable()
export class LeadManagementService {
    constructor(
        @InjectRepository(OrganizationLead)
        private readonly organizationLeadRepository: Repository<OrganizationLead>,
    ) {}

    async allowedLeadsForOrganization(organizationId: number) {
        return this.organizationLeadRepository.find({
            where: {
                organization: {id:organizationId}
            },relations: [
                "lead",
                "lead.leadEducationHistory",
                "lead.leadEmploymentHistory",
                "recipientCompany"
            ]
        });
    }

}