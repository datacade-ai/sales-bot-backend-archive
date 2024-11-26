import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SqsService } from "@ssut/nestjs-sqs";
import { QueueEvent } from "../interface/queue.event.interface";
import { v4 } from 'uuid';
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { EventMessageService } from "../service/event-message.service";
import { Message } from "@ssut/nestjs-sqs/dist/sqs.types";
import { RedisService } from "src/modules/redis/service/redis.service";

@Injectable()
export class QueueProducerService {
  logger = new Logger(QueueProducerService.name)

  private queueName: string;
  constructor( 
    private configService: ConfigService, 
    private readonly sqsService: SqsService,
    private readonly eventMessageService: EventMessageService,
    private readonly redisService: RedisService
  ) {
    this.queueName = this.configService.get<string>( "AWS_BACKEND_SQS_QUEUE_NAME", "" );
  }

  @OnEvent(Events.SEND_MESSAGE_TO_QUEUE)
  async sendMessage( message: QueueEvent ) {

    const { payload,deduplicationId, groupId, isParallelGroup } = message;
    let parallelGroupId:string = groupId;
    try {
      const id =  v4();

      if( isParallelGroup ) {
        parallelGroupId = await this.redisService.getNextParallelGroup(groupId);
      }

      const finalDeduplicationId = `${deduplicationId}_${parallelGroupId}`;

      const payloadForQueue : Message = {
        body: payload,
        id,
        deduplicationId: finalDeduplicationId,
        groupId: parallelGroupId
      }
      
      this.logger.log("Message payload ->",payloadForQueue)
      
      await this.sqsService.send( this.queueName, payloadForQueue );

      this.logger.log(`Message sent to queue: ${this.queueName} on group: ${parallelGroupId}`)

      await this.eventMessageService.createEventLog({
        eventType: groupId,
        payload,
        status: 'PROCESSED'
      });
      
    } catch( error ) {

      await this.eventMessageService.createEventLog({
        eventType: groupId,
        status: 'FAILED',
        error: error.message,
        payload
      }); 

      throw new BadRequestException(error);
    }
  }

}