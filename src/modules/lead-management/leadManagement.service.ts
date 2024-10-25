import {Injectable, Inject, NotFoundException, BadRequestException, forwardRef} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { OrganizationLead } from "./entities/organizationLeads.entity";
import { Repository } from "typeorm";
import { RequestLeadDiscardDto, RequestLeadUnDiscardDto } from "./dto/leadDiscard.dto";
import { Organizations } from "../organization/entities/organization.entity";
import { LeadCommunication } from "./entities/leadCommunication.entity";
import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";
import { FilterOperator, PaginateQuery, paginate } from 'nestjs-paginate'
import { ReturnLeadGridDto } from "./dto/return-lead-grid.dto";
import { BulkLeadCommunicationDto } from "./dto/bulk-lead-communication.dto";


@Injectable()
export class LeadManagementService {
    constructor(
        @InjectRepository(OrganizationLead)
        private readonly organizationLeadRepository: Repository<OrganizationLead>,

        @InjectRepository(LeadCommunication)
        private readonly leadCommunicationRepository: Repository<LeadCommunication>,

       
        @Inject(forwardRef(()=>GeneratedMessageService))
        private readonly generateMessageService: GeneratedMessageService
    ) {}

    async getCommunicationHistoryBulk(organizationLeadIds: number[]): Promise<Record<number, BulkLeadCommunicationDto[]>> {
        const query = this.leadCommunicationRepository.createQueryBuilder('leadCommunication')
          .select('leadCommunication.organizationLeadId', 'organizationLeadId')
          .addSelect('leadCommunication.createdAt', 'createdAt')
          .addSelect('leadCommunication.channel', 'channel')
          .addSelect('leadCommunication.isIncoming', 'isIncoming')
          .where('leadCommunication.organizationLeadId IN (:...organizationLeadIds)', { organizationLeadIds })
          .orderBy('leadCommunication.organizationLeadId', 'ASC')
          .addOrderBy('leadCommunication.createdAt', 'DESC');
    
        const results = await query.getRawMany() as BulkLeadCommunicationDto[];
        
        const result = organizationLeadIds.reduce((acc,curr)=>{
            acc[curr] = results.filter(item=>item.organizationLeadId === curr)
            return acc
        },{} as Record<number,BulkLeadCommunicationDto[]>)
        
        return result;
      }

    async allowedLeadsForOrganization(userOrganizationPermissions:number[],query:PaginateQuery,organizationId:number) {
        const queryBuilder = this.organizationLeadRepository.createQueryBuilder('organizationLead')
        .leftJoinAndSelect('organizationLead.lead', 'lead')
        .leftJoinAndSelect('organizationLead.recipientCompany', 'recipientCompany')
        .leftJoinAndSelect('organizationLead.campaign', 'campaign')
        .where('organizationLead.organizationId = :organizationId', { organizationId })
        .andWhere('organizationLead.isDiscarded = :isDiscarded', { isDiscarded: false })
        .andWhere('organizationLead.baseColumn.userOrganizationId IN (:...userOrganizationPermissions)', { userOrganizationPermissions });

        const paginated = await paginate(query,queryBuilder, {
            sortableColumns: [
                'lead.firstName',
                'lead.lastName',
                'recipientCompany.companyName',
                'lead.email',
                'lastContactedAt',
                'campaign.name',
                'campaign.createdAt',
                'leadStatus'
            ],
            defaultSortBy: [['lastContactedAt', 'DESC']],
            searchableColumns: [
                'lead.firstName',
                'lead.lastName',
                'recipientCompany.companyName',
                'lead.email',
                'campaign.name',
                'campaign.createdAt',
                'lastContactedAt',
                'leadStatus'
            ],
            filterableColumns: {
                'campaign.name': [ FilterOperator.ILIKE ],
                'campaign.createdAt': [FilterOperator.BTW],
                'lead.firstName': [ FilterOperator.ILIKE ],
                'lead.lastName': [ FilterOperator.ILIKE ],
                'lead.email': [ FilterOperator.ILIKE ],
                'recipientCompany.companyName': [ FilterOperator.ILIKE ],
                'lastContactedAt': [FilterOperator.GT, FilterOperator.LT, FilterOperator.BTW],
                'leadStatus': [FilterOperator.EQ]
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
        

        const organizationLeadIds = paginated.data.map(item => item.id)

        if( organizationLeadIds.length === 0){
            return paginated
        }

        const communications = await this.getCommunicationHistoryBulk(organizationLeadIds)
        const transformedData:Promise<ReturnLeadGridDto>[] = paginated.data.map(async (item) => {
                return {
                    isDiscarded: item.isDiscarded,
                    leadId: item.lead.id,
                    firstName: item.lead.firstName,
                    lastName: item.lead.lastName,
                    photoURL: item.lead.photoURL,
                    email: item.lead.email,
                    companyName: item.recipientCompany?.companyName,
                    campaignName: item.campaign.name,
                    campaignCreatedAt: item.campaign.createdAt,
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

        const communicationHistory = await this.getCommunicationHistoryBulk([selectedLead.oid])
        const talkingPoints = await this.getTalkingPointsForLead(organizationId,selectedLead.id)
        selectedLead.talkingPoints = talkingPoints ? talkingPoints.talkingPoints : []
        selectedLead.communicationHistory = communicationHistory[selectedLead.oid]

        return {
            content:selectedLead,
        }
    }
    
    async getTalkingPointsForLead(organizationId:number,leadId:number){
        return this.organizationLeadRepository.findOne({
            where: {
                organization: {id:organizationId},
                lead: {id:leadId}
            },
        })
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