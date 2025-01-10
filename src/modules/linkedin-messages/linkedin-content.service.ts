import { Injectable } from "@nestjs/common";
import { LinkedinContentRepository } from "./repositories/linkedin-content.repository";
import { CreateLinkedinContentDto } from "./dto/create-linkedin-content.dto";
import { LinkedinContent } from "./entities/linkedin-content.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { CreateLinkedinActionsDto } from "../linkedin/dto/create-linkedin-actions.dto";
import { LinkedinCampaignService } from "../linkedin/linkedin-campaign.service";
import { LinkedinActionType } from "../linkedin/entities/linkedin-actions.entity";
import { Events } from "src/events/events.enum";
import { LinkedinActionsService } from "../linkedin/linkedin-actions.service";

@Injectable()
export class LinkedinContentService {
    constructor(
        private readonly linkedinContentRepository: LinkedinContentRepository,
        private readonly eventEmitter: EventEmitter2,
        private readonly linkedinCampaignService: LinkedinCampaignService,
        private readonly linkedinActionsService: LinkedinActionsService
    ) {}

    async bulkCreateLinkedinContent(linkedinContent: CreateLinkedinContentDto[]): Promise<LinkedinContent[]> {
        return this.linkedinContentRepository.bulkCreateLinkedinContent(linkedinContent);
    }

    async getPendingMessagesByCampaignIdAndLeadId(campaignId: number, leadId: number): Promise<LinkedinContent[]> {
        return this.linkedinContentRepository.getPendingMessagesByCampaignIdAndLeadId(campaignId, leadId);
    }

    async createLinkedinContentViaQueryRunner(queryRunner: CustomQueryRunner, linkedinContents: CreateLinkedinContentDto[]): Promise<LinkedinContent[]> {
        return queryRunner.createMany<LinkedinContent>(LinkedinContent, linkedinContents);
    }

    async discardMessagesByOrganizationLeadId(organizationLeadId: number): Promise<void> {
        return this.linkedinContentRepository.discardMessagesByOrganizationLeadId(organizationLeadId);
    }

    async linkedinMessagesHandler(organizationLeadId: number): Promise<void> {
        const [message] = await this.linkedinContentRepository.getMessageByOrganizationLeadId(organizationLeadId);
        
        let account:number;        
        if (message.order === 0) {
            const linkedinCampaign = await this.linkedinCampaignService.selectLeastActiveLinkedinAccountByCampaignId(message.organizationLead.campaignId);
            account = linkedinCampaign.linkedinAccountId;
        } else {
            const latestAction = await this.linkedinActionsService.getLatestActionByOrganizationLeadId(message.organizationLeadId);
            account = latestAction.linkedinAccount.id;
        }
        
        const data: CreateLinkedinActionsDto = {
            linkedinAccountId: account,
            leadId: message.organizationLeadId,
            actionType: LinkedinActionType.MESSAGE,
            actionContentId: message.id,
            campaignId: message.organizationLead.campaignId
        }

        this.eventEmitter.emit(Events.CREATE_LINKEDIN_ACTION, data);
    }
}

