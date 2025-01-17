import { BadRequestException, Injectable } from "@nestjs/common";
import { LinkedinMessagesRepository } from "./repositories/linkedin-messages.repository";
import { CreateLinkedinMessageDto, ExternalCreateLinkedinMessageDto } from "./dto/create-linkedin-message.dto";
import { LinkedinMessages } from "./entities/linkedin-messages.entity";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { LinkedinActionsService } from "../linkedin/linkedin-actions.service";
import { LinkedinActionStatus } from "../linkedin/entities/linkedin-actions.entity";
import { LinkedinActionType } from "../linkedin/entities/linkedin-actions.entity";
import { Logger } from "@nestjs/common";

@Injectable()
export class LinkedinMessagesService {
    private readonly logger = new Logger(LinkedinMessagesService.name);
    constructor(
        private readonly linkedinMessagesRepository: LinkedinMessagesRepository,
        private readonly linkedinActionsService: LinkedinActionsService,
        private readonly eventEmitter: EventEmitter2
    ) {}

    @OnEvent(Events.CREATE_LINKEDIN_MESSAGE)
    async createLinkedinMessage(linkedinMessage: CreateLinkedinMessageDto): Promise<LinkedinMessages> {
        this.logger.debug(`Creating linkedin message for data ${JSON.stringify(linkedinMessage)}`);
        return this.linkedinMessagesRepository.createLinkedinMessage(linkedinMessage);
    }

    async processMessage(linkedinExternalMessage: ExternalCreateLinkedinMessageDto): Promise<LinkedinMessages> {
        const linkedinAction = await this.linkedinActionsService.findOrganizationLeadByLinkedinUrl(
            linkedinExternalMessage.linkedinUrl, 
            linkedinExternalMessage.uniqueId,
            LinkedinActionType.MESSAGE,
            LinkedinActionStatus.COMPLETED
        );

        if(!linkedinAction) {
            throw new BadRequestException("Linkedin action not found");
        }
        
        const data: CreateLinkedinMessageDto = {
            organizationLeadId: linkedinAction.organizationLeadId,
            linkedinAccountId: linkedinAction.linkedinAccountId,
            isIncoming: linkedinExternalMessage.message.isIncoming,
            content: linkedinExternalMessage.message.content,
            campaignId: linkedinAction.campaignId
        };
        this.eventEmitter.emit(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD, linkedinAction.organizationLeadId);
        return this.linkedinMessagesRepository.createLinkedinMessage(data);
    }

    async getMessagesByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinMessages[]> {
        return this.linkedinMessagesRepository.getMessagesByOrganizationLeadId(organizationLeadId);
    }
}