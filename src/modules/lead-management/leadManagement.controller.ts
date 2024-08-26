import { Controller, Get, Inject, Req } from "@nestjs/common";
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
    async getLeads(@Req() req:Request) {
        const user = req.user as PayloadDto;
        const organization = user.organizationIds[0].id;
        return this.leadManagementService.allowedLeadsForOrganization(organization);
    }
}