import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { SqsModule } from "@ssut/nestjs-sqs";
import { SqsOptions } from "@ssut/nestjs-sqs/dist/sqs.types";
import { SQSClient } from "@aws-sdk/client-sqs";
import { QueueProducerService } from "./producer.service";
import { EventMessageService } from "../service/event-message.service";
import { EventMessageRepository } from "../service/event-message.repository";
import { EventMessageLogEntity } from "../entity/event-messages.entity";
import { TypeOrmModule } from "@nestjs/typeorm";

@Module( {
  exports: [ ],
  imports: [
    TypeOrmModule.forFeature([EventMessageLogEntity]),
    ConfigModule.forRoot( {} ),
    SqsModule.registerAsync( {
      imports: [ ConfigModule ],
      inject: [ ConfigService ],
      useFactory: async( configService: ConfigService ): Promise<SqsOptions> => {
        const queueName = configService.get<string>( "AWS_BACKEND_SQS_QUEUE_NAME", "" );
        const queueUrl = configService.get<string>( "AWS_BACKEND_SQS_QUEUE_URL", "" );
        const queueUrlLinkedin = configService.get<string>( "AWS_BACKEND_SQS_QUEUE_URL_LINKEDIN", "" );
        const queueNameLinkedin = configService.get<string>( "AWS_BACKEND_SQS_QUEUE_NAME_LINKEDIN", "" );

        return {
          consumers: [],
          producers: [
            {
              name: queueName,
              queueUrl,
              sqs: new SQSClient( {
                credentials:{
                  accessKeyId: configService.get<string>( "AWS_ACCESS_KEY_ID", "" ),
                  secretAccessKey: configService.get<string>( "AWS_SECRET_ACCESS_KEY", "" ),
                },
                region: configService.get<string>( "AWS_SQS_REGION", "" ),
              } )
            },
            {
              name: queueNameLinkedin,
              queueUrl: queueUrlLinkedin,
              sqs: new SQSClient( {
                credentials:{
                  accessKeyId: configService.get<string>( "AWS_ACCESS_KEY_ID", "" ),
                  secretAccessKey: configService.get<string>( "AWS_SECRET_ACCESS_KEY", "" ),
                },
                region: configService.get<string>( "AWS_SQS_REGION", "" ),
              } )
            },

          ],
        };
      },
    } ),
  ],
  providers: [
    QueueProducerService,
    EventMessageService,
    EventMessageRepository
  ] 
} )
export class QueueProducerModule {}
