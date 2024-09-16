import {Injectable, Inject, NotFoundException} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { OrganizationLead } from "./entities/organizationLeads.entity";
import { Repository, SelectQueryBuilder } from "typeorm";
import { Lead } from "./entities/leads.entity";
import { RequestLeadDiscardDto, RequestLeadUnDiscardDto } from "./dto/leadDiscard.dto";
import { Organizations } from "../organization/entities/organization.entity";
import { CreateLeadCommunicationDto } from "./dto/lead-communication.dto";
import { LeadCommunication } from "./entities/leadCommunication.entity";
import { GenerateMessage } from "../generated-email-management/entities/generateMessage.entity";
import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";

@Injectable()
export class LeadManagementService {
    constructor(
        @InjectRepository(OrganizationLead)
        private readonly organizationLeadRepository: Repository<OrganizationLead>,

        @InjectRepository(Lead)
        private readonly leadsRepository: Repository<Lead>,

        @InjectRepository(LeadCommunication)
        private readonly leadCommunicationRepository: Repository<LeadCommunication>,

        @Inject(GeneratedMessageService)
        private readonly generateMessageService: GeneratedMessageService
    ) {}

    async allowedLeadsForOrganization(organization:Organizations,page:number = 0,recordsOnPage:number=10){
        page = page || 1;
        recordsOnPage = recordsOnPage || 10;

        const query = this.organizationLeadRepository
            .createQueryBuilder('organization_lead')
            
            .innerJoin('organization_lead.organization', 'organization')
            .innerJoin('organization_lead.lead', 'leads')
            .leftJoin("leads.recipientCompany", "recipientCompany")
            .leftJoin("organization_lead.campaign", "campaign")
            
            .where('organization.id = :organizationId', {organizationId:organization.id })

            .select("leads.firstName", "firstName")
            .addSelect("leads.lastName", "lastName")
            .addSelect("leads.email", "email")
            .addSelect("recipientCompany.companyName", "companyName")
            .addSelect("organization_lead.isDiscarded", "isDiscarded")
            .addSelect("campaign.name", "campaignName")
            .addSelect("organization_lead.id", "org_lead_id")
            .addSelect("leads.id", "leadId")
            .addSelect("leads.photoURL", "photoURL")

        const selectedLeads = await query
            .limit(recordsOnPage)
            .offset((page - 1) * recordsOnPage)
            .getRawMany();
        
        const count = await query.getCount()

        for (const lead of selectedLeads) {
            const orgLeadId = lead.org_lead_id
            delete lead.org_lead_id

            const lastCommunication = await this.getLastContactedDate(orgLeadId);
            lead.lastCommunication = lastCommunication;
        }

        return {
            totalRecords: count,
            totalPages: Math.ceil(count / recordsOnPage),
            currentPage: page,
            recordsOnPage: recordsOnPage > count ? count : recordsOnPage,
            content:selectedLeads,
        }
    }

    async getLastContactedDate(organizationLeadId:number){
        const lastCommunication = await this.leadCommunicationRepository.find({
            where: {
                organizationLeadId: organizationLeadId
            },
            order: {
                createdAt: "DESC"
            },
            take: 1
        })

        return lastCommunication.length > 0 ? lastCommunication[0].createdAt : null;
    }

    async getLeadDetails(organizationId: number,leadId:number) {

        const query = this.organizationLeadRepository
            .createQueryBuilder('organizationLead')
            .innerJoin('organizationLead.organization', 'organization')
            .innerJoin('organizationLead.lead', 'leads')
            .leftJoin("leads.recipientCompany", "recipientCompany")
            .leftJoin("leads.leadEducationHistory", "leadEducationHistory")
            .leftJoin("leads.leadEmploymentHistory", "leadEmploymentHistory")
            .where('organization.id = :organizationId', { organizationId })
            .andWhere('leads.id = :leadId', { leadId })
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
            .addSelect("organizationLead.isDiscarded", "isDiscarded")

        const selectedLead = await query
            .getRawOne()

        const count = await query.getCount()

        const talkingPoints = await this.getTalkingPointsForLead(organizationId,selectedLead.id)
        selectedLead.talkingPoints = talkingPoints ? talkingPoints.talkingPoints : []

        return {
            content:selectedLead,
        }
    }
    
    async getTalkingPointsForLead(organizationId:number,leadId:number){
        const data = await this.organizationLeadRepository.findOne({
            where: {
                organization: {id:organizationId},
                lead: {id:leadId}
            },
        })
        return data
    }

    async discardLead(organization:Organizations,LeadDiscardDto:RequestLeadDiscardDto){
    
        const organizationLead = await this.organizationLeadRepository.findOne({
            where:{
                lead:{id:LeadDiscardDto.leadId},
                organization:{id:organization.id}
            },
            relations:["lead"]
        })

        if(!organizationLead){
            throw new NotFoundException("Lead not found")
        }

        await this.organizationLeadRepository.update(organizationLead.id,{
            isDiscarded:true,
            reasonForDiscard:LeadDiscardDto.reasonForDiscard
        })

        this.generateMessageService.discardMessageForLead(organizationLead.lead.id)

        return {
            message:"Lead discarded successfully"
        }
    }

    async unDiscardLead(organization:Organizations,leadUnDiscardDto:RequestLeadUnDiscardDto){
        const organizationLead = await this.organizationLeadRepository.findOne({
            where:{
                lead:{id:leadUnDiscardDto.leadId},
                organization:{id:organization.id}
            },
            relations:["lead"]
        })
        
        if(!organizationLead){
            throw new NotFoundException("Lead not found")
        }

        await this.organizationLeadRepository.update(organizationLead.id,{
            isDiscarded:false,
            reasonForDiscard:null
        })

        this.generateMessageService.undiscardMessageForLead(organizationLead.lead.id)

        return {
            message:"Lead un-discarded successfully"
        }
    }

    async getLeadOrganization(organizationId:number,leadId:number){
        const organizationLead = await this.organizationLeadRepository.findOne({
            where:{
                lead:{id:leadId},
                organization:{id:organizationId}
            }
        })
        return organizationLead
    }
}