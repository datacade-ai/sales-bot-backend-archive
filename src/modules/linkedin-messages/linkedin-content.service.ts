import { Injectable, NotFoundException } from "@nestjs/common";
import { LinkedinContentRepository } from "./repositories/linkedin-content.repository";
import { CreateLinkedinContentDto } from "./dto/create-linkedin-content.dto";
import { LinkedinContent } from "./entities/linkedin-content.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { CreateLinkedinActionsDto } from "../linkedin/dto/create-linkedin-actions.dto";
import { LinkedinCampaignService } from "../linkedin/linkedin-campaign.service";
import { LinkedinActionType } from "../linkedin/entities/linkedin-actions.entity";
import { Events } from "src/events/events.enum";
import { LinkedinActionsService } from "../linkedin/linkedin-actions.service";
import { LeadManagementService } from "../lead-management/leadManagement.service";
import { LinkedinMessagesService } from "./linkedin-messages.service";
import { LinkedinConnectionService } from "./linkedin-connection.service";
// import { PaginateQuery } from "nestjs-paginate";
import { ThreadManagerService } from "../mail/meassage-storage/threadManager.service";

@Injectable()
export class LinkedinContentService {
    constructor(
        private readonly linkedinContentRepository: LinkedinContentRepository,
        private readonly eventEmitter: EventEmitter2,
        private readonly linkedinCampaignService: LinkedinCampaignService,
        private readonly linkedinActionsService: LinkedinActionsService,
        private readonly leadManagementService: LeadManagementService,
        private readonly linkedinMessagesService: LinkedinMessagesService,
        private readonly linkedinConnectionService: LinkedinConnectionService,
        private readonly threadManagerService: ThreadManagerService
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

    async getLinkedinAccountForOrganizationLead(organizationLeadId: number): Promise<number> {
        let account:number;
        
        const latestAction = await this.linkedinActionsService.getLatestActionByOrganizationLeadId(organizationLeadId);

        if (!latestAction) {
            const linkedinCampaign = await this.linkedinCampaignService.selectLeastActiveLinkedinAccountByOrganizationLeadId(organizationLeadId);
            account = linkedinCampaign.linkedinAccountId;
        } else {
            account = latestAction.linkedinAccountId;
        }

        return account;
    }

    @OnEvent(Events.CREATE_LINKEDIN_MESSAGE)
    async linkedinMessagesHandler(organizationLeadId: number): Promise<void> {
        const [message] = await this.linkedinContentRepository.getMessageByOrganizationLeadId(organizationLeadId);
        const account = await this.getLinkedinAccountForOrganizationLead(organizationLeadId);
        
        const data: CreateLinkedinActionsDto = {
            linkedinAccountId: account,
            organizationLeadId: message.organizationLeadId,
            actionType: LinkedinActionType.MESSAGE,
            actionContentId: message.id,
            campaignId: message.organizationLead.campaignId
        }

        this.eventEmitter.emit(Events.CREATE_LINKEDIN_ACTION, data);
    }

    @OnEvent(Events.CREATE_JOB_FOR_LINKEDIN_CONNECTION)
    async linkedinConnectionWithMessageRequestHandler(organizationLeadId: number): Promise<void> {
        try {
            console.log(`[LinkedIn Connection Handler] Starting connection request for organizationLeadId: ${organizationLeadId}`);
            
            let campaignId: number;
            const linkedinContent = await this.linkedinContentRepository.getConnectionMessageByOrganizationLeadId(organizationLeadId);
            console.log(`[LinkedIn Connection Handler] Retrieved linkedinContent:`, linkedinContent);
            
            const account = await this.getLinkedinAccountForOrganizationLead(organizationLeadId);
            console.log(`[LinkedIn Connection Handler] Selected LinkedIn account:`, account);
            
            if (!linkedinContent) {
                console.log(`[LinkedIn Connection Handler] No connection message found, fetching organizationLead details`);
                const organizationLead = await this.leadManagementService.getOrganizationLeadById(organizationLeadId);
                if (!organizationLead) {
                    throw new NotFoundException(`Organization lead not found with id: ${organizationLeadId}`);
                }
                campaignId = organizationLead.campaignId;
            }

            const data: CreateLinkedinActionsDto = {
                linkedinAccountId: account,
                organizationLeadId: organizationLeadId,
                actionType: LinkedinActionType.CONNECT,
                actionContentId: linkedinContent?.id,
                campaignId: campaignId ?? linkedinContent.organizationLead.campaignId
            }
            console.log(`[LinkedIn Connection Handler] Created LinkedIn action data:`, data);

            this.eventEmitter.emit(Events.CREATE_LINKEDIN_ACTION, data);
            console.log(`[LinkedIn Connection Handler] Emitted CREATE_LINKEDIN_ACTION event`);
        } catch (error) {
            console.error(`[LinkedIn Connection Handler] Error processing connection request:`, error);
            throw error;
        }
    }

    // async getCommunicationsList(userOrganizationIds: number[], query: PaginateQuery){
    //     const organizationLeads = await this.leadManagementService.getPaginatedOrganizationLeads(userOrganizationIds, query);

    //     for (const organizationLead of organizationLeads.data) {
    //         const thread = await this.threadManagerService.getOrganizationLeadThreadDetails(organizationLead.id);
    //         organizationLead["info"] = thread;
    //     }

    //     return organizationLeads;
    // }

    // async getCommunicationDetails(organizationLeadId: number) {
    //     const organizationLead = await this.leadManagementService.getOrganizationLeadById(organizationLeadId);
        
    //     if (!organizationLead || !organizationLeadId) {
    //         throw new NotFoundException("Organization lead not found");
    //     }

    //     const messages = await this.linkedinMessagesService.getMessagesByOrganizationLeadId(organizationLead.id);
    //     const connections = await this.linkedinConnectionService.getConnectionsByOrganizationLeadId(organizationLead.id);
    //     const threads = await this.threadManagerService.getThreadsByOrganizationLeadId(organizationLead.id);

    //     return  {
    //         messages,
    //         connections,
    //         threads
    //     }
    // }

    async removeLinkedinContentByOrganizationLeadId(organizationLeadId:number){
        await this.linkedinContentRepository.discardMessagesByOrganizationLeadId(organizationLeadId);
    }
}

