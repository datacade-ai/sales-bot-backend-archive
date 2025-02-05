import { Injectable, Logger } from "@nestjs/common";
import { LinkedinAccountRepository } from "./respositories/linkedin-account.repository";
import { LinkedinAccount } from "./entities/linkedin-account.entity";
import { CreateLinkedinAccountDto } from "./dto/create-linkedin-account.dto";
import { LinkedinCommunicationService } from "./linkedin-communication.service";
import { LinkedinActionsRepository } from "./respositories/linkedin-actions.repository";
import { LinkedinActions, LinkedinActionType } from "./entities/linkedin-actions.entity";
import { QueueEvent } from "../messaging-queue/interface/queue.event.interface";
import { v4 } from "uuid";
import { QueueMessageGroup } from "../messaging-queue/enum/sqs-messages-groups.enum";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { Cron, CronExpression } from "@nestjs/schedule";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class LinkedinAccountService {
    private queueName: string;
    private logger = new Logger(LinkedinAccountService.name);
    
    constructor(
        private readonly linkedinAccountRepository: LinkedinAccountRepository,
        private readonly linkedinCommunicationService: LinkedinCommunicationService,
        private readonly linkedinActionsRepository: LinkedinActionsRepository,
        private readonly eventEmitter: EventEmitter2,
        private readonly configService: ConfigService   
    ) {
        this.queueName = this.configService.get<string>( "AWS_BACKEND_SQS_QUEUE_NAME_LINKEDIN", "" );
    }

    async createLinkedinAccount(linkedinAccount: CreateLinkedinAccountDto): Promise<LinkedinAccount> {
        try {
            this.logger.debug(linkedinAccount.liAtCookie);
            this.logger.debug("Sending request to linkedin");
            const profileDetails     = await this.linkedinCommunicationService.createLinkedinAccount(linkedinAccount);
            this.logger.debug("Request sent to linkedin");
            const linkedinAccountData = {...linkedinAccount, uniqueId: profileDetails.id, imageUrl: profileDetails.image_url, name: profileDetails.name};
            return await this.linkedinAccountRepository.createLinkedinAccount(linkedinAccountData);
        } catch (error) {
            this.logger.error(error);
            throw error;
        }
    }

    @Cron( CronExpression.EVERY_30_MINUTES )  
    async generateSessionBlueprint(){
        const MAX_CONNECTIONS_COUNT = 2
        const MAX_MESSAGES_COUNT = 2

        const accountInfo = await this.linkedinAccountRepository.getLinkedinAccountsActivity();
        
        for (const account of accountInfo) {
            const availableConnections = ( account.dailyConnectionCapacity - account.completedConnections ) > MAX_CONNECTIONS_COUNT ? MAX_CONNECTIONS_COUNT : ( account.dailyConnectionCapacity - account.completedConnections )
            const availableMessages = ( account.dailyMessageCapacity - account.completedMessages ) > MAX_MESSAGES_COUNT ? MAX_MESSAGES_COUNT : ( account.dailyMessageCapacity - account.completedMessages )
            let connections: LinkedinActions[] = [];
            let messages: LinkedinActions[] = [];

            if (availableConnections > 0){
                connections = await this.linkedinActionsRepository.getActionsPendingActionByAccountId(
                    account.linkedinAccountId,
                    LinkedinActionType.CONNECT,
                    availableConnections
                );
            }

            if (availableMessages > 0){
                messages = await this.linkedinActionsRepository.getActionsPendingActionByAccountId(
                    account.linkedinAccountId,
                    LinkedinActionType.MESSAGE,
                    availableMessages
                );
            }

            const sessionBlueprint = {
                id: account.uniqueId,
                connections: connections,
                messages: messages
            }

            const data:QueueEvent = {
                payload: sessionBlueprint,
                deduplicationId: v4(),
                groupId: QueueMessageGroup.LINKEDIN,
                isParallelGroup: false,
                queueName: this.queueName
            }
            
            if(connections.length > 0 || messages.length > 0){
                await this.linkedinActionsRepository.markAsWaitingByIds(connections.map(connection => connection.id));
                await this.linkedinActionsRepository.markAsWaitingByIds(messages.map(message => message.id));
                this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, data);
            }

            }
    }

    @Cron(CronExpression.EVERY_6_HOURS)
    async checkConnectionAcceptance(){
        const allLinkedinAccounts = await this.linkedinAccountRepository.findAllAccounts();

        for (const account of allLinkedinAccounts) {
            const data:QueueEvent = {
                payload: {
                    id: account.uniqueId,
                },
                deduplicationId: v4(),
                groupId: QueueMessageGroup.LINKEDIN_CHECK_CONNECTION,
                isParallelGroup: false,
                queueName: this.queueName
            }
            
            this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, data);
        }
    }

    async flagDisconnected(accountId: string){
        return this.linkedinAccountRepository.flagDisconnected(accountId);
    }

    async validateLinkedinAccountsForUserOrganization(linkedinAccountIds:number[],permittedUserOrganizationIds:number[]){
        const linkedinAccounts = await this.linkedinAccountRepository.findByUserOrganizationIds(permittedUserOrganizationIds,linkedinAccountIds)
        return linkedinAccounts.length === linkedinAccountIds.length;
    }

    async getAccounts(userOrganizationIds:number[],organizationId:number){
        return this.linkedinAccountRepository.findLinkedinAccountsByUserOrganizationId(userOrganizationIds,organizationId)
    }

    async informTokenIssue(accountId:string){
        await this.linkedinAccountRepository.flagDisconnected(accountId)
        this.eventEmitter.emit(Events.LINKEDIN_TOKEN_ISSUE_EMAIL, accountId);
    }

    async deleteLinkedinAccount(accountId: number){
        return this.linkedinAccountRepository.deleteLinkedinAccount(accountId);
    }

    async activateDeactivateLinkedinAccount(accountId: number){
        return this.linkedinAccountRepository.activateDeactivateLinkedinAccount(accountId);
    }

    async getLinkedinAccountByUserOrganizationId(userOrganizationIds:number[],campaignId?:number){
        return this.linkedinAccountRepository.getLinkedinAccountByUserOrganizationId(userOrganizationIds,campaignId);
    }
}