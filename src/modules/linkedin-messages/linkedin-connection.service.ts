import { BadRequestException, Injectable } from "@nestjs/common";
import { LinkedinConnectionsRepository } from "./repositories/linkedin-connections.repository";
import { CreateLinkedinConnectionDto, ProcessLinkedinConnectionDto, ProcessSingleLinkedinConnectionDto } from "./dto/create-linkedin-connection.dto";
import { LinkedinConnections, LinkedinConnectionStatus } from "./entities/linkedin-connection.entity";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { LinkedinActionsService } from "../linkedin/linkedin-actions.service";
import { LinkedinActionType } from "../linkedin/entities/linkedin-actions.entity";
import { LinkedinActionStatus } from "../linkedin/entities/linkedin-actions.entity";
import { Logger } from "@nestjs/common";

@Injectable()
export class LinkedinConnectionService {
    private readonly logger = new Logger(LinkedinConnectionService.name);
    constructor(
        private readonly linkedinConnectionsRepository: LinkedinConnectionsRepository,
        private readonly linkedinActionsService: LinkedinActionsService,
        private readonly eventEmitter: EventEmitter2
    ) {}

    @OnEvent(Events.CREATE_LINKEDIN_CONNECTION)
    async createLinkedinConnection(data: CreateLinkedinConnectionDto): Promise<LinkedinConnections> {
        this.logger.debug(`Creating linkedin connection for data ${JSON.stringify(data)}`);
        return this.linkedinConnectionsRepository.createLinkedinConnection(data);
    }

    async acceptConnections(input: ProcessLinkedinConnectionDto) {
        await Promise.all(
            input.linkedinUrls.map(linkedinUrl => 
                this.processConnection({
                    uniqueId: input.uniqueId,
                    linkedinUrl
                })
            )
        );
    }

    async processConnection(input: ProcessSingleLinkedinConnectionDto) {
        const linkedinAction = await this.linkedinActionsService.findOrganizationLeadByLinkedinUrl(
            input.linkedinUrl, 
            input.uniqueId,
            LinkedinActionType.CONNECT,
            LinkedinActionStatus.COMPLETED
        );

        if(!linkedinAction) {
            throw new BadRequestException("Linkedin action not found");
        }

        const linkedinConnection = await this.linkedinConnectionsRepository.findLinkedinConnectionByOrganizationLeadId(linkedinAction.organizationLeadId,linkedinAction.linkedinAccountId,linkedinAction.campaignId);

        await this.linkedinConnectionsRepository.updateLinkedinConnection(linkedinConnection.id, {
            status: LinkedinConnectionStatus.CONNECTED
        });
        
        this.eventEmitter.emit(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD, linkedinAction.organizationLeadId);
    }

    async getConnectionsByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinConnections[]> {
        return this.linkedinConnectionsRepository.getConnectionsByOrganizationLeadId(organizationLeadId);
    }
}
