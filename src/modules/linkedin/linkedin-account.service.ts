import { Injectable } from "@nestjs/common";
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
import { Cron } from "@nestjs/schedule";

@Injectable()
export class LinkedinAccountService {
    constructor(
        private readonly linkedinAccountRepository: LinkedinAccountRepository,
        private readonly linkedinCommunicationService: LinkedinCommunicationService,
        private readonly linkedinActionsRepository: LinkedinActionsRepository,
        private readonly eventEmitter: EventEmitter2,
    ) {}

    async createLinkedinAccount(linkedinAccount: CreateLinkedinAccountDto): Promise<LinkedinAccount> {
        await this.linkedinCommunicationService.createLinkedinAccount(linkedinAccount);
        return this.linkedinAccountRepository.createLinkedinAccount(linkedinAccount);
    }

    @Cron('0 * * * *')  
    async generateSessionBlueprint(){
        const accountInfo = await this.linkedinAccountRepository.getLinkedinAccountsActivity();
        
        for (const account of accountInfo) {
            
            const availableConnections = account.dailyConnectionCapacity - account.completedConnections
            const availableMessages = account.dailyMessageCapacity - account.completedMessages
            console.log(availableConnections,availableMessages);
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

            if (connections.length > 0 || messages.length > 0){
                const sessionBlueprint = {
                    userOrganizationId: account.userOrganizationId,
                    organizationId: account.organizationId,
                    connections: connections,
                    messages: messages
                }

                const data:QueueEvent = {
                    payload: sessionBlueprint,
                    deduplicationId: v4(),
                    groupId: QueueMessageGroup.LINKEDIN,
                    isParallelGroup: false
                }
                
                this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, data);
            }
        }
    }

    async flagDisconnected(accountId: number){
        return this.linkedinAccountRepository.flagDisconnected(accountId);
    }

    async validateLinkedinAccountsForUserOrganization(linkedinAccountIds:number[],permittedUserOrganizationIds:number[]){
        const linkedinAccounts = await this.linkedinAccountRepository.findByUserOrganizationIds(permittedUserOrganizationIds,linkedinAccountIds)
        return linkedinAccounts.length === linkedinAccountIds.length;
    }

    async getAccounts(userOrganizationIds:number[],organizationId:number){
        return this.linkedinAccountRepository.findLinkedinAccountsByUserOrganizationId(userOrganizationIds,organizationId)
    }
}