import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { AuthModule } from '../auth/auth.module';
import { SlackController } from './slack/controller/slack.controller';
import { SlackService } from './slack/services/slack.service';
import { SlackApiService } from './slack/services/slack.api';
import { SlackRepository } from './slack/repository/slack.repository';
import { SlackEntity } from './slack/entity/slack.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationService } from './notification.service';
import { WhatsAppService } from './whatsapp/whatsapp-api.service';
import { RolesModule } from '../roles/roles.module';
@Module({
  controllers: [
    EventsController,
    SlackController
  ],
  providers: [
    EventsService,
    SlackService,
    SlackApiService,
    SlackRepository,
    NotificationService,
    WhatsAppService
  ],
  imports: [
    AuthModule,
    RolesModule, 
    TypeOrmModule.forFeature([
      SlackEntity
    ])  
  ]
})
export class EventsModule {}
