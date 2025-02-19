/* eslint-disable @typescript-eslint/no-explicit-any */
import { Body, Controller, Get, Inject, Param, Post, Query, ValidationPipe } from "@nestjs/common";
import { LeadManagementService } from "../service/leadManagement.service";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../../../organization/entities/organization.entity";
import { Paginate, PaginateQuery } from "nestjs-paginate";
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";
import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { LeadTransaction } from "../service/leadTransaction";
import { PaginationDto } from "../../../common/dto/pagination-dto";
import { LeadFinderService } from "../service/lead-finder.service";
import { PeopleFiltersDto } from "../../lead-providers/dto/ocean-search-params.dto";
import { CompaniesFiltersDto } from "../../lead-providers/dto/ocean-search-params.dto";
import { LeadCreationRequestDto } from "../dto/lead-transaction/lead-creation-request.dto";
import { RequestLeadDiscardDto, RequestLeadUnDiscardDto } from "../dto/leadDiscard.dto";
import { EnrichmentResponse } from "../dto/ocean-webhook-request.dto";
import { SaveResearchBodyDto } from "../dto/save-research-body.dto";
import { CompanyStorageService } from "../../lead-datastore/services/company-storage.service";

@Controller("leads")
export class LeadManagementController {
    constructor(
        @Inject(LeadManagementService)
        private readonly leadManagementService: LeadManagementService,
        
        @Inject(LeadTransaction)
        private readonly leadTransaction: LeadTransaction,

        @Inject(LeadFinderService)
        private readonly leadFinderService:LeadFinderService,

        @Inject(CompanyStorageService)
        private readonly companyStorageService:CompanyStorageService
    ) {}

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])


    @Get()
    async getLeads(
        @Organization() organization:Organizations,
        @Paginate() paginate:PaginateQuery,
        @UserOrganizationsPermissions() userOrganizationPermissions:number[]
    ) {
        return this.leadManagementService.allowedLeadsForOrganization(userOrganizationPermissions,paginate,organization.id);
    }

    @Get("/:organizationLeadId")
    async getLeadDetails(@Param("organizationLeadId") organizationLeadId:number){
        return this.leadManagementService.getLeadDetails(organizationLeadId)
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get("/inbox")
    async getCommunicationHistory(
        @UserOrganizationsPermissions() userOrganizationPermissions:number[],
        @Query(new ValidationPipe({ transform: true })) paginate: PaginationDto
    ){
        return this.leadManagementService.getOrganizationLeadInbox(userOrganizationPermissions,paginate)
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])    
    @Post("discard")
    async discardLead(@Body() leadDiscardDto:RequestLeadDiscardDto){
        return this.leadManagementService.discardLead(leadDiscardDto);
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Post("un-discard")
    async unDiscardLead(@Organization() organization:Organizations,@Body() leadUnDiscardDto:RequestLeadUnDiscardDto){
        return this.leadManagementService.unDiscardLead(organization,leadUnDiscardDto);
    }

    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    @Post("ai/research")
    async saveResearchData(@Body( new ValidationPipe({ transform: true }) ) researchDataDto: SaveResearchBodyDto ){
        await this.leadManagementService.saveResearchData(researchDataDto)
        return {
            message: "Research data saved successfully"
        }
    }

    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    @Post("/ai/create-lead")
    async createLead(@Body( new ValidationPipe({ transform: true }) ) researchDataDto: LeadCreationRequestDto ){
        return this.leadTransaction.StartTransactionV2(researchDataDto)
    }

    @Post("/sample")
    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    async getSampleLeads(
        @Body("peopleFilters") peopleFilters:PeopleFiltersDto,
        @Body("companiesFilters") companiesFilters:CompaniesFiltersDto
    ){
        return this.leadFinderService.getSampleLeads(peopleFilters,companiesFilters)
    }

    @Post("/webhook")
    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    async webhook(@Body() body:EnrichmentResponse){
        this.leadFinderService.ingestLeads(body)
        return {
            message: "Leads ingested successfully"
        }
    }

    @Get("/company")
    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    async getCompanyByDomain(@Query("domain") domain:string){
        try {
            return await this.companyStorageService.getCompanyByDomain(domain.trim())
        } catch (error) {
            console.log(error)
            return {
                message: "Company not found"
            }
        }
    }
}