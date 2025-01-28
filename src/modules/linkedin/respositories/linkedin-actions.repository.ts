import { In, Repository } from "typeorm";
import { LinkedinActions, LinkedinActionStatus, LinkedinActionType} from "../entities/linkedin-actions.entity";
import { CreateLinkedinActionsDto } from "../dto/create-linkedin-actions.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { BadRequestException } from "@nestjs/common";
import { LinkedinCampaignRepository } from "./linkedin-campaign.repository";
import { LinkedinAccount } from "../entities/linkedin-account.entity";

export class LinkedinActionsRepository {

    constructor(
        @InjectRepository(LinkedinActions)
        private readonly linkedinActionsRepository: Repository<LinkedinActions>,
        private readonly linkedinCampaignRepository: LinkedinCampaignRepository
    ) {}

    async createLinkedinAction(linkedinAction: CreateLinkedinActionsDto): Promise<LinkedinActions> {
        const newLinkedinAction = this.linkedinActionsRepository.create(linkedinAction);
        return this.linkedinActionsRepository.save(newLinkedinAction);
    }

    async getActionsPendingActionByAccountId(accountId: number,actionType: LinkedinActionType,take: number): Promise<LinkedinActions[]> {
        return this.linkedinActionsRepository.find({
            where: {
                linkedinAccountId: accountId,
                actionType: actionType,
                actionStatus: LinkedinActionStatus.PENDING
            },
            relations: {
                organizationLead: {
                    lead: true
                },
                actionContent: true
            },
            take: take,
            select:{
                organizationLead: {
                    id: true,
                    lead: {
                        id: true,
                        linkedinURL: true
                    }
                },
                actionType: true,
                actionStatus: true,
                linkedinAccountId: true,
                actionContent: {
                    id: true,
                    body: true,
                    subject: true
                },  
                id: true
            }
        });
    }

    async updateActionStatus(actionId: number,actionStatus: LinkedinActionStatus){
        return this.linkedinActionsRepository.update({ id: actionId }, {
            actionStatus: actionStatus
        }).catch((error)=>{
            throw new BadRequestException(error.message);
        });
    }

    async getActionById(actionId: number): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.findOne({
            where: {
                id: actionId
            },
            relations: {
                actionContent: true
            }
        });
    }

    async findOrganizationLeadByLinkedinUrl(linkedinUrl: string,uniqueId: string,actionType: LinkedinActionType,actionStatus: LinkedinActionStatus): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.findOne({
            where: {
                organizationLead: {
                    lead: {
                        linkedinURL: linkedinUrl
                    }
                },
                linkedinAccount:{
                    uniqueId:uniqueId
                },
                actionType: actionType,
                actionStatus: actionStatus
            },
            relations:{
                actionContent: true
            }
        })
    }

    async getPendingActionsPerLinkedinAccount(accountIds: number[]): Promise<{count: number, linkedinAccountId: number}[]> {
        const response = this.linkedinActionsRepository
            .createQueryBuilder("actions")
            .select("actions.linkedinAccountId", "linkedinAccountId")
            .addSelect("count(distinct actions.id)", "count")
            .where("actions.linkedinAccountId IN (:...ids)", { ids: accountIds })
            .andWhere("actions.actionStatus = :actionStatus", { actionStatus: LinkedinActionStatus.PENDING })
            .groupBy("actions.linkedinAccountId")
            .orderBy("count(distinct actions.id)")
            .getRawMany();
        return response;
    }

    async getLatestActionByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.findOne({
            where: {
                organizationLeadId: organizationLeadId
            },
            relations:{
                linkedinAccount: true
            },
            order: {
                id: "DESC"
            }
        });
    }

    async getLastUsedLinkedinAccountByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinAccount> {
        const action = await this.linkedinActionsRepository.findOne({
            where: {
                organizationLeadId: organizationLeadId
            },
            relations: {
                linkedinAccount: true
            }
        });
        if (!action) {
            throw new Error("No linkedin account found for organization lead");
        }
        return action.linkedinAccount;
    }
    
    async markAsWaitingByIds(actionIds: number[]){
        return this.linkedinActionsRepository.update({
            id: In(actionIds)
        }, 
        {
            actionStatus: LinkedinActionStatus.WAITING_FOR_RESPONSE
        });
    }

    async getAllWaitingActions(): Promise<LinkedinActions[]>{
        return this.linkedinActionsRepository.find({
            where: {
                actionStatus: LinkedinActionStatus.WAITING_FOR_RESPONSE
            }
        });
    }

    async getActionsByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinActions[]> {
        return this.linkedinActionsRepository.find({
            where: {
                organizationLeadId: organizationLeadId,
                actionStatus: In([LinkedinActionStatus.WAITING_FOR_RESPONSE,LinkedinActionStatus.PENDING])
            }
        });
    }
}