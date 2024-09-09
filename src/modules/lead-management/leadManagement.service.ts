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
        page = page || 1;
        recordsOnPage = recordsOnPage || 10;

        const query = this.organizationLeadRepository
            .createQueryBuilder('organizationLead')
            .innerJoin('organizationLead.organization', 'organization')
            .innerJoin('organizationLead.lead', 'leads')
            .leftJoin("leads.recipientCompany", "recipientCompany")
            .leftJoin("leads.leadEducationHistory", "leadEducationHistory")
            .leftJoin("leads.leadEmploymentHistory", "leadEmploymentHistory")
            .where('organization.id = :organizationId', { organizationId })
            .select("leads.id", "id")
            .addSelect("leads.firstName", "firstName")
            .addSelect("leads.lastName", "lastName")
            .addSelect("leads.linkedinURL", "linkedinURL")
            .addSelect("leads.title", "title")
            .addSelect("leads.photoURL", "photoURL")
            .addSelect("leads.twitterURL", "twitterURL")
            .addSelect("leads.githubURL", "githubURL")
            .addSelect("leads.facebookURL", "facebookURL")
            .addSelect("leads.headline", "headline")
            .addSelect("leads.email", "email")
            .addSelect("leads.state", "state")
            .addSelect("leads.city", "city")
            .addSelect("leads.country", "country")
            .addSelect("leads.phoneNumbers", "phoneNumbers")
            .addSelect("recipientCompany.companyName", "companyName")
            .addSelect("recipientCompany.website", "website")
            .addSelect("recipientCompany.linkedinURL", "recipientCompanyLinkedinURL")
            .addSelect("recipientCompany.facebookURL", "recipientCompanyFacebookURL")
            .addSelect("recipientCompany.twitterURL", "recipientCompanyTwitterURL")
            .addSelect("recipientCompany.phoneNumbers", "recipientCompanyPhoneNumbers")
            .addSelect("recipientCompany.logoURL", "logoURL")
            .addSelect("recipientCompany.primaryDomain", "primaryDomain")
            .addSelect("leadEmploymentHistory.history", "employmentHistory")
            .addSelect("leadEducationHistory.history", "educationHistory")
            .addSelect("organizationLead.talkingPoints", "talkingPoints")
            .addSelect("organizationLead.campaignId", "campaignId")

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