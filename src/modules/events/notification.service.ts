import { Injectable, Logger } from '@nestjs/common';

import { Events } from 'src/events/events.enum';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { SlackService } from './slack/services/slack.service';
import { WhatsAppService } from './whatsapp/whatsapp-api.service';
import { NotificationType } from 'src/common/enum/user-notification.enum';
import { NotificationData, NotificationEvent, SlackNotificationData, SseNotificationData, WhatsAppNotificationData } from './dto/notification-interface';
import { NotificationChannel } from './dto/notification-interface';
import { UserOrganizationService } from '../roles/userOrganization.service';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class NotificationService {
  logger = new Logger(NotificationService.name)
  leadReplyTemplate = this.configService.get<string>('WHATSAPP_LEAD_REPLY_TEMPLATE');

  constructor(
    private readonly slackService: SlackService,
    private readonly whatsAppService: WhatsAppService,
    private readonly eventEmitter: EventEmitter2,
    private readonly userOrganizationService: UserOrganizationService,
    private readonly configService: ConfigService     
  ) {}


  @OnEvent(Events.SEND_NOTIFICATION_EVENT)
  async notify( payload: NotificationEvent ): Promise<void> {
    const notifications = payload.channels.map(channel => this.sendToChannel(channel, payload.type, payload.data));
    await Promise.allSettled(notifications);
  }

  private async sendToChannel(
    channel: NotificationChannel, 
    type: NotificationType,
    data: NotificationData
  ): Promise<void> {
    try {
      switch (channel) {
        case NotificationChannel.SLACK:
          if (!data[NotificationChannel.SLACK]) {
            throw new Error('Slack data is required');
          }
          await this.handleSlackNotification(type, data[NotificationChannel.SLACK]);
          break;

        case NotificationChannel.WHATSAPP:
          if (!data[NotificationChannel.WHATSAPP]) {
            throw new Error('WhatsApp data is required');
          }
          await this.handleWhatsAppNotification(type, data[NotificationChannel.WHATSAPP]);
          break;

        case NotificationChannel.SSE:
          if (!data[NotificationChannel.SSE]) {
            throw new Error('SSE data is required');
          }
          await this.handleSseNotification(type, data[NotificationChannel.SSE]);
          break;

        default:
          this.logger.warn(`Unsupported notification channel: ${channel}`);
      }
    } catch (error) {
      this.logger.error(`Failed to send ${type} notification to ${channel}:`, error);
    }
  }
    
  private async handleSlackNotification(type: NotificationType, data: SlackNotificationData) {
    const slackIntegration = await this.slackService.findSlackIntegrationByOrganizationId(data.organizationId);

    if(! slackIntegration.enabled){
      return;
    }

    const slackMessage = this.formatSlackMessage(type, data);
    await this.slackService.sendMessageToChannel({
      organizationId: data.organizationId,
      message: slackMessage
    });
  }

  private async handleWhatsAppNotification(type: NotificationType, data: WhatsAppNotificationData) {
    const template = this.getWhatsAppTemplate(type);
    const phoneNumbers = await this.userOrganizationService.findUserPhoneNumbersByOrganizationAndRoles(data.userOrganizationId,data.organizationId, [ Roles.ORGANIZATION_ADMIN, Roles.ORGANIZATION_OWNER ]);
    const promises = phoneNumbers.map(phoneNumber => this.whatsAppService.sendTemplateMessage(phoneNumber, template, data.parameters));
    await Promise.all(promises);
  }

  private async handleSseNotification(type: NotificationType, data: SseNotificationData) {
    this.eventEmitter.emit(Events.SEND_NOTIFICATION, {
      userId: data.userId,
      data: {
        type,
        message: data.message,
        data: data.additionalData
      }
    });
  }

  private formatSlackMessage(type: NotificationType, data: SlackNotificationData): string {
    switch (type) {
      case NotificationType.LEAD_REPLIED:
        return `🔔 *Lead Reply Alert*\n${data.slackMessage}`;
    }
  }

  private getWhatsAppTemplate(type: NotificationType): string {
    switch (type) {
      case NotificationType.LEAD_REPLIED:
        return this.leadReplyTemplate;
    }
  }
}
