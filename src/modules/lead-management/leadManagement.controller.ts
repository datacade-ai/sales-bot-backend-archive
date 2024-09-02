import { Controller, Get, Inject, Query, Req } from "@nestjs/common";
import { LeadManagementService } from "./leadManagement.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { User } from "src/decorators/user.decorator";
import { Organization } from "src/decorators/organization.decorator";
import { Organizations } from "../organization/entities/organization.entity";

@Controller("leads")
export class LeadManagementController {
    constructor(
        @Inject(LeadManagementService)
        private readonly leadManagementService: LeadManagementService
    ) {}

    @Get()
    async getLeads(@Organization() organization:Organizations,@Query("page") page:number,@Query("recordsOnPage") recordsOnPage:number) {
        return this.leadManagementService.allowedLeadsForOrganization(organization.id,page,recordsOnPage);
    }
}