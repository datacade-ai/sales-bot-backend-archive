import { NotificationType } from "src/common/enum/user-notification.enum";

export enum NotificationChannel {
    SLACK = 'slack',
    WHATSAPP = 'whatsapp',
    SSE = 'sse'
  }
  
  interface BaseNotificationData {
    organizationId: number;
  }
  
  export interface SlackNotificationData extends BaseNotificationData {
    slackMessage: string;
  }
  
  export interface WhatsAppNotificationData extends BaseNotificationData {
    userOrganizationId: number;
    parameters: string[];
  }
  
  export  interface SseNotificationData extends BaseNotificationData {
    userId: number;
    message: string;
    additionalData?: Record<string, unknown>;
  }
  
  export type NotificationData = {
    [ NotificationChannel.SLACK ]?: SlackNotificationData;
    [ NotificationChannel.WHATSAPP ]?: WhatsAppNotificationData;
    [ NotificationChannel.SSE ]?: SseNotificationData;
  };

  export interface NotificationEvent {
    type: NotificationType;
    channels: NotificationChannel[];
    data: NotificationData;
  }