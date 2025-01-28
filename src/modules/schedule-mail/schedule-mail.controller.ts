import { Controller, Get, Query } from "@nestjs/common";
import { ScheduleMailService } from "./service/schedule-mail.service";
import { ScheduledMail } from "./entity/schedule-mail.entity";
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
    getScheduledMessagesByOrganizationLeadId(@UserOrganizationsPermissions() userOrganizationIds: number[], @Query() query: PaginateQuery): Promise<ScheduledMail[]> {
        return this.scheduleMailService.getScheduledMessagesByUserOrganizationIds(userOrganizationIds,query);
    }
}