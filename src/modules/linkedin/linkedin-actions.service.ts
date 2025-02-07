import { Injectable } from "@nestjs/common";
import { CreateLinkedinActionsDto } from "./dto/create-linkedin-actions.dto";
import { LinkedinActionsRepository } from "./respositories/linkedin-actions.repository";
import { LinkedinActions, LinkedinActionStatus, LinkedinActionType } from "./entities/linkedin-actions.entity";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { CreateCommunicationDto } from "../communication/dto/communication.dto";
import { Logger } from "@nestjs/common";
import { v4 as uuidv4 } from 'uuid';
import { ContentType } from "../content/entities/content.entity";
import { LinkedinCampaignService } from "./linkedin-campaign.service";
import { LinkedinCampaign } from "./entities/linkedin-campaign.entity";
import { LinkedinAccount } from "./entities/linkedin-account.entity";
import { ProcessLinkedinConnectionDto, ProcessLinkedinMessageDto } from "./dto/linkedin-incomming.dto";
import { Cron, CronExpression } from "@nestjs/schedule";
import { SendLinkedinMessageDto } from "./dto/send-linkedin-message-dto";
import { ContentService } from "../content/content.service";
import { createHash } from "crypto";
import { CommunicationService } from "../communication/service/communication.service";

@Injectable()
export class LinkedinActionsService {
    private readonly logger = new Logger(LinkedinActionsService.name);

    constructor(
        private readonly linkedinActionsRepository: LinkedinActionsRepository,
        private readonly eventEmitter: EventEmitter2,
        private readonly linkedinCampaignService: LinkedinCampaignService,
        private readonly contentService: ContentService,
        private readonly communicationService:CommunicationService
    ) {}

    @OnEvent(Events.CREATE_LINKEDIN_ACTION)
    async createLinkedinAction(linkedinAction: CreateLinkedinActionsDto): Promise<LinkedinActions> {
        if (linkedinAction.actionType === LinkedinActionType.CONNECT) {
            const leastActiveLinkedinAccount = await this.selectLeastActiveLinkedinAccountByCampaignId(linkedinAction.campaignId);
            linkedinAction.linkedinAccountId = leastActiveLinkedinAccount.linkedinAccountId;
        } else {
            const lastUsedLinkedinAccount = await this.getLastUsedLinkedinAccountByOrganizationLeadId(linkedinAction.organizationLeadId);
            linkedinAction.linkedinAccountId = lastUsedLinkedinAccount.id;
        }

        if (!linkedinAction.linkedinAccountId) {
            throw new Error("No linkedin account found for action");
        }

        return this.linkedinActionsRepository.createLinkedinAction(linkedinAction);
    }

    async completeAction(actionId: number){
        const action = await this.linkedinActionsRepository.getActionById(actionId);
        await this.linkedinActionsRepository.updateActionStatus(actionId, LinkedinActionStatus.COMPLETED)
        
        const data:CreateCommunicationDto = {
            organizationLeadId: action.organizationLeadId,
            metadata: {
                messageId: uuidv4(),
                linkedinAccountId: action.linkedinAccountId
            },
            body: action.actionContent.body,
            type: this.getContentType(action.actionType),
            isIncoming: false
        }

        // create communication for this actions once performed 
        await this.eventEmitter.emitAsync(Events.CREATE_COMMUNICATION, data);

        // mark as sent the content of this action
        await this.eventEmitter.emitAsync(Events.MARK_AS_SENT,action.actionContentId)

        // mark work as done for organization lead
        await this.eventEmitter.emitAsync(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD, action.organizationLeadId);
        this.logger.debug(`Updating action status for action ${actionId}`);
    }

    async failAction(actionId: number){
        const action = await this.linkedinActionsRepository.getActionById(actionId);
        await this.linkedinActionsRepository.updateActionStatus(actionId, LinkedinActionStatus.FAILED)

        // mark as sent the content of this action
        await this.eventEmitter.emitAsync(Events.MARK_AS_SENT,action.actionContentId)

        // mark work as done for organization lead
        await this.eventEmitter.emitAsync(Events.MARK_WORK_AS_DONE_FOR_ORGANIZATION_LEAD, action.organizationLeadId);
        this.logger.debug(`Updating action status for action ${actionId}`);
    }

    @Cron(CronExpression.EVERY_2_HOURS)
    async failActions(){
        const actions = await this.linkedinActionsRepository.getAllWaitingActions();
        await Promise.all(actions.map(action => this.failAction(action.id)));
    }

    getContentType(actionType: LinkedinActionType): ContentType {
        return actionType === LinkedinActionType.MESSAGE ? ContentType.LINKEDIN_MESSAGE : ContentType.LINKEDIN_CONNECTION_MESSAGE;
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

    async selectLeastActiveLinkedinAccountByCampaignId(campaignId: number): Promise<LinkedinCampaign> {
        const accounts = await this.linkedinCampaignService.getLinkedinAccountsByCampaignId(campaignId);
        
        if (!accounts.length) {
            throw new Error("No linkedin accounts found for campaign");
        }

        const pendingActions = await this.getPendingActionsPerLinkedinAccount(accounts.map(account => account.linkedinAccountId));
        if (! pendingActions.length) {
            const randomIndex = Math.floor(Math.random() * accounts.length);
            return accounts[randomIndex];
        }

        return accounts.find(account => pendingActions[0].linkedinAccountId === account.linkedinAccountId);
    }

    async getLastUsedLinkedinAccountByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinAccount> {
        return this.linkedinActionsRepository.getLastUsedLinkedinAccountByOrganizationLeadId(organizationLeadId);
    }

    async processMessage(input: ProcessLinkedinMessageDto){
        console.log("processMessage->",input)
        const cleanUrl = input.linkedinUrl.endsWith('/') ? input.linkedinUrl.slice(0, -1) : input.linkedinUrl;
        const action = await this.findOrganizationLeadByLinkedinUrl(
            cleanUrl,
            input.uniqueId,
            LinkedinActionType.MESSAGE,
            LinkedinActionStatus.COMPLETED
        );

        const messageId = this.createMessageHash(action.organizationLeadId, input.linkedinUrl, input.message.content, "input.message.subject", this.getContentType(action.actionType), action.linkedinAccountId);

        const data:CreateCommunicationDto = {
            organizationLeadId: action.organizationLeadId,
            metadata: {
                messageId: messageId,
                linkedinAccountId: action.linkedinAccountId
            },
            body: input.message.content,
            type: this.getContentType(action.actionType),
            isIncoming: input.message.isIncoming
        }

        this.eventEmitter.emit(Events.CREATE_COMMUNICATION, data);
    }

    createMessageHash(
        organizationLeadId: number, 
        linkedinUrl:string,
        body:string,
        subject:string,
        type:ContentType,
        linkedinAccountId:number
    ):string{
        const hash = createHash('md5');
        hash.update(`${organizationLeadId}-${linkedinUrl}-${body}-${subject}-${type}-${linkedinAccountId}`);
        return hash.digest('hex');
    }

    async processingleConnection(linkedinUrl: string, uniqueId: string){
        try {
            const cleanUrl = linkedinUrl.endsWith('/') ? linkedinUrl.slice(0, -1) : linkedinUrl;
            const action = await this.findOrganizationLeadByLinkedinUrl(
                cleanUrl,
                uniqueId,
                LinkedinActionType.CONNECT,
                LinkedinActionStatus.COMPLETED
            );
            const messageId = this.createMessageHash(action.organizationLeadId, cleanUrl, action.actionContent.body, action.actionContent.subject, this.getContentType(action.actionType), action.linkedinAccountId);
            const data: CreateCommunicationDto = {
                organizationLeadId: action.organizationLeadId,
                metadata: {
                    messageId: messageId,
                    linkedinAccountId: action.linkedinAccountId
                },
                body: action.actionContent.body,
                type: this.getContentType(action.actionType),
                isIncoming: true
            };

            await this.communicationService.createCommunication(data)
            await this.eventEmitter.emitAsync(Events.TRIGGER_SUCCESS_NODE_FOR_CONNECTION_MESSAGE, action.organizationLeadId);
        } catch (error) {
            console.log("error->",error);
        }
    }

    async processConnection(input: ProcessLinkedinConnectionDto) {
        const { linkedinUrls, uniqueId } = input;
        console.log("processConnection->",linkedinUrls)
        await Promise.all(linkedinUrls.map(url => this.processingleConnection(url, uniqueId)));
    }

    async markAsWaitingByIds(ids: number[]){
        await this.linkedinActionsRepository.markAsWaitingByIds(ids);
    }

    async sendLinkedinMessage(input: SendLinkedinMessageDto){
        const action = await this.linkedinActionsRepository.getLatestActionByOrganizationLeadId(input.organizationLeadId);
        const newContent = await this.contentService.createManualLinkedinMessage(input.organizationLeadId, input.message);
        
        if(!action){
            throw new Error("No action found for organization lead");
        }

        const newAction:CreateLinkedinActionsDto = {
            organizationLeadId: input.organizationLeadId,
            actionType: LinkedinActionType.MESSAGE,
            campaignId: action.campaignId,
            actionContentId: newContent.id
        }

        await this.createLinkedinAction(newAction);
    }

}