import { QueueMessageGroup } from "../enum/sqs-messages-groups.enum";

export interface QueueEvent {
    payload: unknown;
    deduplicationId: string ; 
    groupId: QueueMessageGroup;
    isParallelGroup:boolean;
    queueName?: string;
  }