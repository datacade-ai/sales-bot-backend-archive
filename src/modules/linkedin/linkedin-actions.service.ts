import { Injectable } from "@nestjs/common";
import { CreateLinkedinActionsDto } from "./dto/create-linkedin-actions.dto";
import { LinkedinActionsRepository } from "./respositories/linkedin-actions.repository";
import { LinkedinActions, LinkedinActionStatus, LinkedinActionType } from "./entities/linkedin-actions.entity";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { CreateLinkedinMessageDto } from "../linkedin-messages/dto/create-linkedin-message.dto";
import { CreateLinkedinConnectionDto } from "../linkedin-messages/dto/create-linkedin-connection.dto";
import { Logger } from "@nestjs/common";

@Injectable()
export class LinkedinActionsService {
    private readonly logger = new Logger(LinkedinActionsService.name);

    constructor(
        private readonly linkedinActionsRepository: LinkedinActionsRepository,
        private readonly eventEmitter: EventEmitter2
    ) {}

    @OnEvent(Events.CREATE_LINKEDIN_ACTION)
    async createLinkedinAction(linkedinAction: CreateLinkedinActionsDto): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.createLinkedinAction(linkedinAction);
    }

    async completeAction(actionId: number){
        const action = await this.linkedinActionsRepository.getActionById(actionId);
        await this.linkedinActionsRepository.updateActionStatus(actionId, LinkedinActionStatus.COMPLETED)
        if (action.actionType === LinkedinActionType.MESSAGE){
            const data:CreateLinkedinMessageDto = {
                organizationLeadId: action.organizationLeadId,
                linkedinAccountId: action.linkedinAccountId,
                isIncoming: false,
                content: action.actionContent.body,
                campaignId: action.campaignId
            }

            this.logger.debug(`Creating linkedin message for action ${actionId}`);

            this.eventEmitter.emit(Events.CREATE_LINKEDIN_MESSAGE, data);
        } else if (action.actionType === LinkedinActionType.CONNECT){
            const data:CreateLinkedinConnectionDto = {
                linkedinAccountId: action.linkedinAccountId,
                organizationLeadId: action.organizationLeadId,
                campaignId: action.campaignId,
                content: action?.actionContent?.body || ""
            }
            this.logger.debug(`Creating linkedin connection for action ${actionId}`);

            this.eventEmitter.emit(Events.CREATE_LINKEDIN_CONNECTION, data);
        }
        this.eventEmitter.emit(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD, action.organizationLeadId);
        this.logger.debug(`Updating action status for action ${actionId}`);
    }

    async findOrganizationLeadByLinkedinUrl(linkedinUrl: string,uniqueId: string,actionType: LinkedinActionType,actionStatus: LinkedinActionStatus): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.findOrganizationLeadByLinkedinUrl(linkedinUrl,uniqueId,actionType,actionStatus);
    }

    async getPendingActionsPerLinkedinAccount(accountIds: number[]) {
        return this.linkedinActionsRepository.getPendingActionsPerLinkedinAccount(accountIds);
    }

    async getLatestActionByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.getLatestActionByOrganizationLeadId(organizationLeadId);
    }
}