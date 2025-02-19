import {Injectable, NotFoundException, BadRequestException} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { OrganizationLead } from "../../platform/entities/organizationLeads.entity";
import { In, IsNull, Not, Repository } from "typeorm";
import { RequestLeadDiscardDto, RequestLeadUnDiscardDto } from "../dto/leadDiscard.dto";
import { Organizations } from "../../../organization/entities/organization.entity";
import { LeadCommunication } from "../../platform/entities/leadCommunication.entity";
import { FilterOperator, PaginateQuery, paginate } from 'nestjs-paginate'
import { ReturnLeadGridDto } from "../dto/return-lead-grid.dto";
import { BulkLeadCommunicationDto } from "../dto/bulk-lead-communication.dto";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { SaveResearchBodyDto } from "../dto/save-research-body.dto";
import { NotificationDto } from "../../../events/dto/notification.dto";
import { NotificationMessage, NotificationType } from "src/common/enum/user-notification.enum";
import { LeadStatus } from "../../platform/enum/lead-status.enum";
import { UpdateOrganizationLeadByIdDto, UpdateOrganizationLeadDto } from "../dto/update-lead-dto";
import { Lead } from "../../platform/entities/leads.entity";
import { ResearchParamsDto } from "../../../content/dto/research-param.dto";
import { LeadSource } from "../../../campaign-v2/enum/lead-source";
import { PaginationDto } from "../../../common/dto/pagination-dto";
import { Logger } from "@nestjs/common";
import { ScheduleStatus } from "../../../schedule-mail/enum/schedule-status.enum";
import { LinkedinActionStatus } from "../../../linkedin/entities/linkedin-actions.entity";
import { OrganizationLeadRepository } from "../repository/organization-lead.repository";
import { LeadRepository } from "../repository/lead.repository";
import { CreateLeadListDto } from "../dto/create-lead-list.dto";
import { OrganizationLeadInboxDto } from "../dto/organization-lead-inbox.dto";
import { CompanyStorageService } from "../../lead-datastore/services/company-storage.service";
import { LeadDetailsDto } from "../dto/lead-details.dto";
import { CompanyResponse } from "../../lead-providers/dto/company-response.dto";

@Injectable()
export class LeadManagementService {
    private readonly logger = new Logger(LeadManagementService.name);
    constructor(
        @InjectRepository(OrganizationLead)
        private readonly organizationLeadRepository: Repository<OrganizationLead>,
        @InjectRepository(LeadCommunication)
        private readonly leadCommunicationRepository: Repository<LeadCommunication>,
        private readonly eventEmitter: EventEmitter2,
        private readonly leadRepository: LeadRepository,
        private readonly organizationLeadRepositoryService: OrganizationLeadRepository,
        private readonly companyStorageService: CompanyStorageService
    ) {}

    async getOrganizationLeadsByUserOrganizationIdsWithScheduledContent(userOrganizationIds: number[],query: PaginateQuery) {
        return this.organizationLeadRepository.find(
          {
            where:[
            {
              userOrganizationId: In(userOrganizationIds),
              leadStatus: In([LeadStatus.CONTACTED, LeadStatus.EMAIL_GENERATED]),
              contents: {
                scheduledMail: {
                    status: ScheduleStatus.SCHEDULED
                }
              }
            },
            {
              userOrganizationId: In(userOrganizationIds),
              leadStatus: In([LeadStatus.CONTACTED, LeadStatus.EMAIL_GENERATED]),
              contents: {
                linkedinAction: {
                    actionStatus: LinkedinActionStatus.PENDING
                }
            }
            }],
            relations:{
                contents:{
                    scheduledMail:true,
                    linkedinAction:true
                },
                lead:true
            },
            skip: (query.page - 1) * query.limit,
            take: query.limit,
            order: {
              createdAt: 'DESC'
            }
          }
        )
      }

    @OnEvent(Events.UPDATE_ORGANIZATION_LEAD)
    async updateOrganizationLead(payload:UpdateOrganizationLeadDto){
        this.logger.debug("updating organization  lead: ",payload.leadId,payload.campaignId)
        const { leadId, campaignId, organizationLeadUpdate } = payload
        await this.organizationLeadRepository.update({
            leadId,
            campaignId
        },{
            ...organizationLeadUpdate
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
    }

    @OnEvent(Events.UPDATE_ORGANIZATION_LEAD_BY_ID)
    async updateOrganizationLeadById(payload:UpdateOrganizationLeadByIdDto){
        const { organizationLeadId, organizationLeadUpdate } = payload
        await this.organizationLeadRepository.update({
            id: organizationLeadId
        },{
            ...organizationLeadUpdate
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
    }

    async getOrganizationLeadById(organizationLeadId:number){
        return this.organizationLeadRepositoryService.findOne(organizationLeadId)
    }

    async getOrganizationLeadByLeadIdAndCampaignId(leadId:number,campaignId:number){
        return this.organizationLeadRepositoryService.findByLeadIdAndCampaignId(leadId,campaignId)
    }

    async getOrganizationLeadByOrganizationLeadId(organizationLeadId:number){
        return this.organizationLeadRepositoryService.findCampaignAndLeadByOrganizationLeadId(organizationLeadId)
    }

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
        const organizationLeadIds: number[] = [];
        const domains = new Set<string>();

        const paginated = await paginate(query, this.organizationLeadRepository, {
            where: {
                organization: {id: organizationId},
                isDiscarded:false,
                userOrganizationId: In(userOrganizationPermissions)
            },
            sortableColumns: [
                'lead.firstName',
                'lead.lastName',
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
                'lastContactedAt': [FilterOperator.GT, FilterOperator.LT, FilterOperator.BTW],
                'leadStatus': [FilterOperator.EQ],
                'campaign.parentId': [FilterOperator.EQ]
            },
            relations: {
                lead:{
                    recipientCompany:true
                },
                campaign:true,
                communications:true            }
        });


        for (let i = 0; i < paginated.data.length; i++) {
            organizationLeadIds.push(paginated.data[i].id);
            domains.add(paginated.data[i].lead.recipientCompany?.primaryDomain || paginated.data[i].lead.domain);
        }

        const companies = await this.companyStorageService.getCompaniesByDomain([...domains])

        if( organizationLeadIds.length === 0){
            return paginated
        }

        const transformedData:Promise<ReturnLeadGridDto>[] = paginated.data.map(async (item) => {
                const domain = item.lead.recipientCompany?.primaryDomain || item.lead.domain
                
                const recipientCompany = companies.find(company=>company.domain === domain)
                
                const communicationHistory = item.communications.map(communication=>{
                    return {
                        id: communication.id,
                        isIncoming: communication.isIncoming,
                        type: communication.type,
                        createdAt: communication.createdAt,
                        organizationLeadId: communication.organizationLeadId
                    }
                });

                return {
                    isDiscarded: item.isDiscarded,
                    leadId: item.lead.id,
                    firstName: item.lead.firstName,
                    lastName: item.lead.lastName,
                    photoURL: item.lead.photoURL,
                    email: item.lead.email,
                    companyName: recipientCompany?.name ?? null,
                    companyLogoURL: recipientCompany?.logo ?? null,
                    campaignName: item.campaign.name,
                    campaignCreatedAt: item.campaign.createdAt,
                    lastCommunication: item.lastContactedAt,
                    communicationHistory: communicationHistory,
                    organizationLeadCreatedAt: item.createdAt,
                    leadStatus: item.leadStatus,
                    leadTitle: item.lead.title,
                    organizationLeadId: item.id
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

    async getLeadDetails(organizationLeadId:number) {
        const selectedLead = await this.organizationLeadRepository.findOne({
            where:{
                id:organizationLeadId
            },
            relations:{
                communications:true,
                lead:{recipientCompany:true},
                organization:true,
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })

        const recipientCompany = await this.companyStorageService.getCompanyByDomain(selectedLead.lead.recipientCompany?.primaryDomain || selectedLead.lead.domain)

        const leadDetailsDto:LeadDetailsDto = {
            oid: selectedLead.id,
            talkingPoints: selectedLead.talkingPoints,
            isDiscarded: selectedLead.isDiscarded,
            campaignId: selectedLead.campaignId,
            id: selectedLead.lead.id,
            firstName: selectedLead.lead.firstName,
            lastName: selectedLead.lead.lastName,
            linkedinURL: selectedLead.lead.linkedinURL,
            title: selectedLead.lead.title,
            photoURL: selectedLead.lead.photoURL,
            email: selectedLead.lead.email,
            state: selectedLead.lead.state,
            city: selectedLead.lead.city,
            country: selectedLead.lead.country,
            domain: selectedLead.lead.recipientCompany?.primaryDomain || selectedLead.lead.domain,
            communicationHistory: selectedLead.communications.map(communication => {
                return {
                    id: communication.id,
                    type: communication.type,
                    createdAt: communication.createdAt,
                    isIncoming: communication.isIncoming,
                    classificationType: communication.classificationType,
                    body: communication.body
                };
            }),
            recipientCompany: {
                companyName: recipientCompany?.name,
                companyLogoURL: recipientCompany?.logo,
                domain: recipientCompany?.domain
            }
        }

        return leadDetailsDto
    }
    
    async discardLead(LeadDiscardDto:RequestLeadDiscardDto){
        const organizationLead = await this.organizationLeadRepository.findOne({
            where:{
                id:LeadDiscardDto.organizationLeadId
            }
        })

        if(!organizationLead){
            throw new NotFoundException("Lead not found")
        }

        await this.organizationLeadRepository.update(organizationLead.id,{
            isDiscarded:true,
            reasonForDiscard:LeadDiscardDto.reasonForDiscard
        })

        // this.generateMessageService.discardMessageForLead(organizationLead.lead.id)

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

        // this.generateMessageService.undiscardMessageForLead(organizationLead.lead.id)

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


    async saveResearchData(researchDataDto:SaveResearchBodyDto){
        const { context:{ organizationLeadId }, research_report  } = researchDataDto
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const talkingPoints:Record<string,any> = {
            research_report
        }

        await this.organizationLeadRepository.update( { id : organizationLeadId },{ 
            talkingPoints,
            leadStatus:LeadStatus.WRITING_EMAIL
        }).catch((error)=>{
                throw new BadRequestException(error)
        })

        const organizationLeadWithRelations = await this.sendEventToWriteEmail(organizationLeadId)
        
        const researchNotification:NotificationDto ={
            userId: organizationLeadWithRelations.userOrganization.userId,
            data: {
                type: NotificationType.LEAD_RESEARCH_GENERATED,
                message: NotificationMessage.LEAD_RESEARCH_GENERATED,
                data: {
                    organizationLeadId: organizationLeadWithRelations.id,
                    campaignId: organizationLeadWithRelations.campaignId,
                    photoURL: organizationLeadWithRelations.lead.photoURL,
                    leadName: `${organizationLeadWithRelations.lead.firstName} ${organizationLeadWithRelations.lead.lastName}`.trim(),
                }
            }
        }

        this.eventEmitter.emit(Events.SEND_NOTIFICATION, researchNotification )
    }

    @OnEvent(Events.START_WRITE_EMAIL_EVENT)
    async sendEventToWriteEmail( organizationLeadId:number){
        const organizationLeadWithRelations = await this.organizationLeadRepository.findOne({
            where:{
                id: organizationLeadId
                },
                relations:{
                    lead:true,
                    organization:true,
                    recipientCompany:true,
                    campaign:{
                        approach:true,
                        tone:true,
                        personality:true,
                        language:true
                    },
                    userOrganization:true
                }
            });

        this.eventEmitter.emit(Events.SEND_EMAIL_EVENT_TO_AI, organizationLeadWithRelations);
        return organizationLeadWithRelations;
    }

    async getOrganizationLeadWithLatestCampaign(campaignId:number,leadId:number){
        return this.organizationLeadRepository.findOne({
            where:{
                campaignId,
                leadId
            },
            relations:{
                campaign:true,
                lead:true,
                organization:true,
                recipientCompany:true,
            }
        })
    }

    @OnEvent(Events.UPLOAD_LEAD_LIST)
    async createLeadList(createLeadListDto:CreateLeadListDto){
        const { campaign, userOrganizationId, leads } = createLeadListDto

       const leadsToCreate = leads.map(lead=> {
        const leadToCreate : Partial<Lead> = {
            firstName: lead.firstName,
            lastName: lead.lastName,
            email: lead.email,
            domain: lead.domain,
            ...(lead.title && { title:lead.title }),
            leadSource: LeadSource.CSV
        }
        return leadToCreate
       })

       const createdLeads = await this.leadRepository.createMany(leadsToCreate)

        const organizationLeadsToCreate = createdLeads.map(lead=> {
        const organizationLeadToCreate : Partial<OrganizationLead> = {
            lead: lead,
            campaignId: campaign.id,
            userOrganizationId,
            organizationId: campaign.baseColumn.userOrganization.organizationId
        }
        return organizationLeadToCreate
       })

       const createdOrganizationLeads = await this.organizationLeadRepositoryService.createMany(organizationLeadsToCreate)

       for( let i = 0; i < createdOrganizationLeads.length; i++ ){
            const organizationLead = createdOrganizationLeads[i]
            const lead = createdLeads[i]

            const researchParams: ResearchParamsDto = {
                companyName: lead.domain,
                companyDomain: lead.domain,
                companyDescription: lead.domain,
                leadName: `${lead.firstName} ${lead.lastName}`.trim(),
                leadTitle: lead.title,
                productService: campaign.productService,
                productName: campaign.productServiceName,
                productDescription: campaign.productServiceDescription,
                productServiceName: campaign.productService,
                keyFeatures: campaign.keyFeatures,
                painPoints: campaign.painPoints,
                proofPoints: campaign.proofPoints,
                context: {
                    organizationLeadId: organizationLead.id
                }
            }
         
            this.eventEmitter.emit(Events.CREATE_RESEARCH_DATA, researchParams)
        }
    }

    @OnEvent(Events.NOTIFY_JOB_EXECUTION)
    async markWorkAsDoneForOrganizationLead( payload:{campaignId:number,leadId:number} ){
        const organizationLead = await this.getOrganizationLeadByLeadIdAndCampaignId(payload.leadId,payload.campaignId)
        this.eventEmitter.emit(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD, organizationLead.id)
    }

    async getPaginatedOrganizationLeads(userOrganizationIds: number[], query: PaginateQuery) {
        const organizationLeads = await paginate(query, this.organizationLeadRepository, {
            where: {
                userOrganizationId: In(userOrganizationIds),
                leadStatus: In([LeadStatus.CONTACTED, LeadStatus.REPLIED])
            },
            sortableColumns: ['createdAt', 'leadStatus'],
            defaultSortBy: [['createdAt', 'DESC']],
            filterableColumns: {
                leadStatus: [FilterOperator.EQ],
                createdAt: [FilterOperator.BTW, FilterOperator.GT, FilterOperator.LT]
            },
            select: ['id', 'createdAt', 'leadStatus', 'lead','lead.firstName','lead.lastName','lead.email','lead.photoURL','lastContactedAt'],
            relations: {
                lead: true
            }
        });
        
        return organizationLeads
    }

    async getOrganizationLeadInbox(userOrganizationPermissions: number[], query:PaginationDto) {
        const organizationLeads = await this.organizationLeadRepositoryService.findOrganizationLeadsByUserOrganizationPermissions(
            userOrganizationPermissions,
            query
        )

        const transformedData = [];

        for (const organizationLead of organizationLeads.data) {
            const { communications, lead, lastContactedAt, isRead } = organizationLead            
            const lastCommunication = communications[communications.length - 1]
            const { firstName, lastName, photoURL } = lead
            
            const inboxDetails: OrganizationLeadInboxDto = {
                organizationLeadId: organizationLead.id,
                type: lastCommunication.type,
                lastCommunicationClassification: lastCommunication.classificationType,
                photoURL,
                name: `${firstName} ${lastName}`.trim(),
                lastContactedAt,
                isRead
            }

            transformedData.push(inboxDetails);
        }

        return {
            data: transformedData,
            meta: organizationLeads.meta
        }
    }

    async getLeadReferenceIdsByOrganizationId(organizationId:number){
        const organizationLeads = await this.organizationLeadRepository.find({
            where:{
                organizationId:organizationId,
                lead:{
                    referenceId:Not(IsNull())
                }
            },
            relations:{
                lead:true
            }
        })

        return organizationLeads.map(organizationLead=>organizationLead.lead.referenceId)
    }

    @OnEvent(Events.MARK_LEAD_AS_IN_WORKFLOW)
    async markLeadAsInWorkflow(organizationLeadId:number){
        await this.organizationLeadRepository.update(organizationLeadId,{
            leadStatus: LeadStatus.IN_WORKFLOW
        })
    }

    async createManualRecipientCompany(){
        const leadsWithCompanies = await this.organizationLeadRepository.find({
            where:{
                recipientCompanyId:Not(IsNull())
            },
            relations:{
                lead:true,
                recipientCompany:true
            }
        })

        for(const leadWithCompany of leadsWithCompanies){
            const { lead, recipientCompany } = leadWithCompany
            
            const company:Partial<CompanyResponse> = {
                domain: recipientCompany.primaryDomain,
                name: recipientCompany.companyName,
                logo: recipientCompany.logoURL
            }
            console.log(company)
            this.companyStorageService.storeCompany(company as CompanyResponse,lead.referenceId)
        }
    }
}