import { Controller } from "@nestjs/common";
import { LinkedinMessagesService } from "./linkedin-messages.service";
import { LinkedinMessages } from "./entities/linkedin-messages.entity";
import { Body, Post } from "@nestjs/common";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { ExternalCreateLinkedinMessageDto } from "./dto/create-linkedin-message.dto";
import { ProcessLinkedinConnectionDto } from "./dto/create-linkedin-connection.dto";
import { LinkedinConnections } from "./entities/linkedin-connection.entity";
import { LinkedinConnectionService } from "./linkedin-connection.service";


@Controller("linkedin-messages")
export class LinkedinMessagesController {
    constructor(
        private readonly linkedinMessagesService: LinkedinMessagesService,
        private readonly linkedinConnectionService: LinkedinConnectionService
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
    async acceptedConnection(@Body() data: ProcessLinkedinConnectionDto): Promise<LinkedinConnections> {
        return this.linkedinConnectionService.processConnection(data);
    }
}