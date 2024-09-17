import { Body, Controller, Get, Inject, Param, Post, Query, Req } from "@nestjs/common";
import { LeadManagementService } from "./leadManagement.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { User } from "src/decorators/user.decorator";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../organization/entities/organization.entity";
import { RequestLeadDiscardDto, RequestLeadUnDiscardDto } from "./dto/leadDiscard.dto";
import { Paginate, PaginateQuery } from "nestjs-paginate";

@Controller("leads")
export class LeadManagementController {
    constructor(
        @Inject(LeadManagementService)
        private readonly leadManagementService: LeadManagementService
    ) {}

    @Get()
    async getLeads(
        @Organization() organization:Organizations,
        @Paginate() paginate:PaginateQuery,
        @Query("leadId") leadId:number
    ) {
        if (leadId) {
            return this.leadManagementService.getLeadDetails(organization.id,leadId);
        }
        return this.leadManagementService.allowedLeadsForOrganization(paginate,organization.id);

    }

    @Post("discard")
    async discardLead(@Organization() organization:Organizations,@Body() leadDiscardDto:RequestLeadDiscardDto){
        return this.leadManagementService.discardLead(organization,leadDiscardDto);
    }

    @Post("un-discard")
    async unDiscardLead(@Organization() organization:Organizations,@Body() leadUnDiscardDto:RequestLeadUnDiscardDto){
        return this.leadManagementService.unDiscardLead(organization,leadUnDiscardDto);
    }

}