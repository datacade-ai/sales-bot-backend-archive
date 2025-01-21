import { Controller } from "@nestjs/common";
import { LinkedinMessagesService } from "./linkedin-messages.service";
import { LinkedinMessages } from "./entities/linkedin-messages.entity";
import { Body, Post } from "@nestjs/common";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { ExternalCreateLinkedinMessageDto } from "./dto/create-linkedin-message.dto";
import { ProcessLinkedinConnectionDto } from "./dto/create-linkedin-connection.dto";
import { LinkedinConnectionService } from "./linkedin-connection.service";
// import { PaginateQuery } from "nestjs-paginate";
import { LinkedinContentService } from "./linkedin-content.service";
// import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";


@Controller("linkedin-messages")
export class LinkedinMessagesController {
    constructor(
        private readonly linkedinMessagesService: LinkedinMessagesService,
        private readonly linkedinConnectionService: LinkedinConnectionService,
        private readonly linkedinContentService: LinkedinContentService
    ) {}

    @Post("create")
    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    async createLinkedinMessage(@Body() data: ExternalCreateLinkedinMessageDto): Promise<LinkedinMessages> {
        return this.linkedinMessagesService.processMessage(data);
    }

    @Post("accepted-connection")
    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    async acceptedConnection(@Body() data: ProcessLinkedinConnectionDto) {
        await this.linkedinConnectionService.acceptConnections(data);
    }

    // @Get("get-communications")
    // async getCommunications(
    //     @UserOrganizationsPermissions() userOrganizationIds: number[],
    //     @Query() query: PaginateQuery
    // ) {
    //     return this.linkedinContentService.getCommunicationsList(userOrganizationIds, query);
    // }

    // @Get("get-communication-details")
    // async getCommunicationDetails(@Query("id") id: number) {
    //     return this.linkedinContentService.getCommunicationDetails(id);
    // }
}