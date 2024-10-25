import { Injectable } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { LeadNotificationDto } from "../dto/user-notification.dto";
import { CampaignsV2Service } from "../campaignsv2.service";

@Injectable()
export class CampaignListenerService {
  constructor(
    private readonly campaignService: CampaignsV2Service
  ) {}

  @OnEvent(Events.NOTIFY_USER_FOR_LEAD_UPDATE)
  async notifyUserForLeadCreation(payload: LeadNotificationDto) {
    await this.campaignService.notifyUserForLeadCreation(payload)
  }
}
