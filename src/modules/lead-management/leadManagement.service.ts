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
import { FilterOperator, FilterSuffix, Paginate, PaginateQuery, paginate, Paginated } from 'nestjs-paginate'
import { ReturnLeadGridDto } from "./dto/return-lead-grid.dto";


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

    async getCommunicationHistoryBulk(organizationLeadIds: number[]): Promise<Record<number, any[]>> {
        const query = this.leadCommunicationRepository.createQueryBuilder('leadCommunication')
          .select('leadCommunication.organizationLeadId', 'organizationLeadId')
          .addSelect('leadCommunication.createdAt', 'createdAt')
          .addSelect('leadCommunication.channel', 'channel')
          .where('leadCommunication.organizationLeadId IN (:...organizationLeadIds)', { organizationLeadIds })
          .orderBy('leadCommunication.organizationLeadId', 'ASC')
          .addOrderBy('leadCommunication.createdAt', 'DESC');
    
        const results = await query.getRawMany();
        
        const result = organizationLeadIds.reduce((acc,curr)=>{
            acc[curr] = results.filter(item=>item.organizationLeadId === curr)
            return acc
        },{} as Record<number,any[]>)
        
        return result;
      }

    async allowedLeadsForOrganization(query:PaginateQuery,organizationId:number) {
        const paginated = await paginate(query, this.organizationLeadRepository, {
            where: {
                organization: {id: organizationId},
                isDiscarded:false
            },
            sortableColumns: [
                'lead.firstName',
                'lead.lastName',
                'lead.recipientCompany.companyName',
                'lead.email',
                'lastContactedAt'
            ],
            defaultSortBy: [['lastContactedAt', 'DESC']],
            searchableColumns: [
                'lead.firstName',
                'lead.lastName',
                'lead.recipientCompany.companyName',
                'lead.email',
            ],
            relations: ['lead','lead.recipientCompany','campaign']
        });
        
        const organizationLeadIds = paginated.data.map(item => item.id)
        const communications = await this.getCommunicationHistoryBulk(organizationLeadIds)
        console.log(communications)
        const transformedData:Promise<ReturnLeadGridDto>[] = paginated.data.map(async (item) => {
                return {
                    isDiscarded: item.isDiscarded,
                    leadId: item.lead.id,
                    firstName: item.lead.firstName,
                    lastName: item.lead.lastName,
                    photoURL: item.lead.photoURL,
                    email: item.lead.email,
                    companyName: item.lead.recipientCompany?.companyName,
                    campaignName: item.campaign.name,
                    lastCommunication: item.lastContactedAt,
                    communicationHistory: communications[item.id]
                }
            })

        paginated.data = await Promise.all(transformedData) as unknown as OrganizationLead[]

        return paginated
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
            .addSelect("organizationLead.id", "oid")

        
        const selectedLead = await query
            .getRawOne()

        const count = await query.getCount()

        const communicationHistory = await this.getCommunicationHistoryBulk([selectedLead.oid])
        const talkingPoints = await this.getTalkingPointsForLead(organizationId,selectedLead.id)
        selectedLead.talkingPoints = talkingPoints ? talkingPoints.talkingPoints : []
        selectedLead.communicationHistory = communicationHistory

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