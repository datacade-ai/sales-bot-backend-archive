import { Repository } from "typeorm";
import { LinkedinActions, LinkedinActionStatus, LinkedinActionType} from "../entities/linkedin-actions.entity";
import { CreateLinkedinActionsDto } from "../dto/create-linkedin-actions.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { BadRequestException } from "@nestjs/common";

export class LinkedinActionsRepository {

    constructor(
        @InjectRepository(LinkedinActions)
        private readonly linkedinActionsRepository: Repository<LinkedinActions>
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
                }
            },
            take: take,
            select:{
                organizationLead: {
                    id: true,
                    lead: {
                        linkedinURL: true
                    }
                },
                actionType: true,
                actionStatus: true,
                linkedinAccountId: true,
                actionData: {
                    messageBody: true,
                    messageSubject: true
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
            }
        })
    }

}