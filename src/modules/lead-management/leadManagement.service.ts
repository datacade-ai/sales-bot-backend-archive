import {Injectable, Inject} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { OrganizationLead } from "./entities/organizationLeads.entity";
import { Repository } from "typeorm";
import { Lead } from "./entities/leads.entity";

@Injectable()
export class LeadManagementService {
    constructor(
        @InjectRepository(OrganizationLead)
        private readonly organizationLeadRepository: Repository<OrganizationLead>,

        @InjectRepository(Lead)
        private readonly leadsRepository: Repository<Lead>
    ) {}

    async allowedLeadsForOrganization(organizationId: number,page:number = 0,recordsOnPage:number=10) {

        const leads = await this.organizationLeadRepository.find(
            {
                where:{
                organization: {id:organizationId}
            },
            relations:["lead"],
            select:["lead"]
        })

        const leadsList = Array.from(new Set(leads.map(l => l.lead.id)))

        page = page || 1;
        recordsOnPage = recordsOnPage || 10;

        const query = await this.leadsRepository
            .createQueryBuilder("leads")
            .leftJoin("leads.recipientCompany", "recipientCompany")
            .leftJoin("leads.leadEducationHistory", "leadEducationHistory")
            .leftJoin("leads.leadEmploymentHistory", "leadEmploymentHistory")
            .leftJoin("leads.generateMessages", "generateMessage")
            .where("generateMessage.isCurrent = :current",{current:true})
            .andWhere("leads.id IN (:...leadsList)", { leadsList })
            .select([
                "leads.id",
                "leads.firstName",
                "leads.lastName",
                "leads.linkedinURL",
                "leads.title",
                "leads.photoURL",
                "leads.twitterURL",
                "leads.githubURL",
                "leads.facebookURL",
                "leads.headline",
                "leads.email",
                "leads.state",
                "leads.city",
                "leads.country",
                "leads.phoneNumbers",
                "recipientCompany.companyName",
                "recipientCompany.website",
                "recipientCompany.linkedinURL",
                "recipientCompany.facebookURL",
                "recipientCompany.twitterURL",
                "recipientCompany.phoneNumbers",
                "recipientCompany.logoURL",
                "recipientCompany.primaryDomain",
                "leadEmploymentHistory.history",
                "leadEducationHistory.history",
                "generateMessage.campaign"
            ])

            const selectedLeads = await query
            .limit(recordsOnPage)
            .offset((page - 1) * recordsOnPage)
            .getRawMany()

            const count = await query.getCount()


            for (const lead of selectedLeads) {
                const talkingPoints = await this.getTalkingPointsForLead(organizationId,lead.id)
                lead.talkingPoints = talkingPoints ? talkingPoints.talkingPoints : []
            }

        return {
            totalRecords: count,
            totalPages: Math.ceil(count / recordsOnPage),
            currentPage: page,
            recordsOnPage: recordsOnPage > count ? count : recordsOnPage,
            content:selectedLeads,
        }
    }
    
    async getTalkingPointsForLead(organizationId:number,leadId:number){
        const data = await this.organizationLeadRepository.findOne({
            where: {
                organization: {id:organizationId},
                lead: {id:leadId}
            },
            // select: ["talkingPoints"]
        })
        return data
    }
}