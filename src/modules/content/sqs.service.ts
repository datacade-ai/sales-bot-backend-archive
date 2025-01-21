import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { QueueMessageGroup } from "../messaging-queue/enum/sqs-messages-groups.enum";
import { QueueEvent } from "../messaging-queue/interface/queue.event.interface";
import { ResearchRequestDto } from "./dto/research-request.dto";
import { Events } from "src/events/events.enum";

@Injectable()
export class SqsService {
    constructor(
        private readonly eventEmitter: EventEmitter2
    ){}

    async sendResearchData(data: ResearchRequestDto){
        const queueMessage : QueueEvent = {
            payload: data,
            groupId: QueueMessageGroup.RESEARCH_FOR_LEAD,
            isParallelGroup: true,
            deduplicationId: data.context.organizationLeadId.toString()
        };

        this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, queueMessage);
    }
}