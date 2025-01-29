import { Controller, Get, Query } from "@nestjs/common";
import { ScheduleMailService } from "./service/schedule-mail.service";
import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";
import { PaginateQuery } from "nestjs-paginate";
import { Roles } from "src/common/db/seeds/utils/enums";
import { Role } from "src/guards/role.decorator";

@Controller('schedule-mail')
export class ScheduleMailController {
    constructor(
        private readonly scheduleMailService: ScheduleMailService
    ){}

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    @Get('scheduled')
    getScheduledMessagesByOrganizationLeadId(@UserOrganizationsPermissions() userOrganizationIds: number[], @Query() query: PaginateQuery) {
        return this.scheduleMailService.getScheduledMessagesByUserOrganizationIds(userOrganizationIds,query);
    }
}