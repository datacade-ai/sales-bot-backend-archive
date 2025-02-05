import { Body, Controller, Get, Post, Query } from "@nestjs/common";
import { ScheduleMailService } from "./service/schedule-mail.service";
import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";
import { PaginateQuery } from "nestjs-paginate";
import { Roles } from "src/common/db/seeds/utils/enums";
import { Role } from "src/guards/role.decorator";
import { PaginationDto } from "./dto/pagination.dto";
import { ReplyEmailDto } from "../mail/dto/reply-email.dto";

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

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    @Get('filters')
    getScheduledMessagesCountByOrganizationLeadId(@UserOrganizationsPermissions() userOrganizationIds: number[], @Query() query: PaginationDto) {
        return this.scheduleMailService.getPaginatedScheduledMessagesByUserOrganizationIds(userOrganizationIds,query);
    }

    @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
    @Post('send-reply')
    sendReplyToMessage(@UserOrganizationsPermissions() userOrganizationIds: number[], @Body() body: ReplyEmailDto) {
        return this.scheduleMailService.sendReplyToMessages(userOrganizationIds,body);
    }
}
