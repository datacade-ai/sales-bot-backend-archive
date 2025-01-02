import { Injectable } from "@nestjs/common";
import { CreateLinkedinActionsDto } from "./dto/create-linkedin-actions.dto";
import { LinkedinActionsRepository } from "./respositories/linkedin-actions.repository";
import { LinkedinActions, LinkedinActionStatus } from "./entities/linkedin-actions.entity";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";

@Injectable()
export class LinkedinActionsService {
    constructor(private readonly linkedinActionsRepository: LinkedinActionsRepository) {}

    @OnEvent(Events.CREATE_LINKEDIN_ACTION)
    async createLinkedinAction(linkedinAction: CreateLinkedinActionsDto): Promise<LinkedinActions> {
        return this.linkedinActionsRepository.createLinkedinAction(linkedinAction);
    }

    async completeAction(actionId: number){
        return this.linkedinActionsRepository.updateActionStatus(actionId, LinkedinActionStatus.COMPLETED);
    }
}