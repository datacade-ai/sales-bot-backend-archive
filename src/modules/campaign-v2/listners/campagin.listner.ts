import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { CampaignsService } from "../campaigns.service";
import { LeadNotificationDto } from "../dto/user-notification.dto";

@Injectable()
export class CampaignListenerService {
  constructor(
    private readonly campaignService: CampaignsService
  ) {}

  @OnEvent(Events.NOTIFY_USER_FOR_LEAD_UPDATE)
  async notifyUserForLeadCreation(payload: LeadNotificationDto) {
    await this.campaignService.notifyUserForLeadCreation(payload)
  }
}
