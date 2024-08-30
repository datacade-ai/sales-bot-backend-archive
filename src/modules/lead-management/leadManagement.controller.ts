import { Controller, Get, Inject, Query, Req } from "@nestjs/common";
import { LeadManagementService } from "./leadManagement.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";

@Controller("leads")
export class LeadManagementController {
    constructor(
        @Inject(LeadManagementService)
        private readonly leadManagementService: LeadManagementService
    ) {}

    @Get()
    async getLeads(@Req() req:Request,@Query("page") page:number,@Query("recordsOnPage") recordsOnPage:number) {
        const user = req.user as PayloadDto;
        const organization = user.organizationIds[0].id;
        return this.leadManagementService.allowedLeadsForOrganization(organization,page,recordsOnPage);
    }
}