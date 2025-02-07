import { Injectable, Logger } from '@nestjs/common';
import { LinkedinAccountService } from 'src/modules/linkedin/linkedin-account.service';
import { MailService } from 'src/modules/mail/mail.service';
import { GetAnalyticsDto } from '../dto/get-analytics.dto';
import { CampaignAnalyticsService } from 'src/modules/campaign-v2/service/campaign-analytics.service';

@Injectable()
export class AnalyticsService {

    private readonly logger = new Logger(AnalyticsService.name);
    
    constructor(
        private readonly linkedinAccountService:LinkedinAccountService,
        private readonly mailService:MailService,
        private readonly campaignAnalyticsService:CampaignAnalyticsService

    ) {}

    async getAnalytics(userOrganizationIds:number[],getAnalyticsDto:GetAnalyticsDto){
        let totalLinkedinConnectionCapacity = 0;
        let totalLinkedinMessagesCapacity = 0;
        let totalEmailCapacity = 0;
        const {parentCampaignId,startDate,endDate,campaignId} = getAnalyticsDto;

        const campaignStatistics = await this.campaignAnalyticsService.getCampaignStatistics(userOrganizationIds,parentCampaignId,startDate,endDate);
        const linkedinAccounts = await this.linkedinAccountService.getLinkedinAccountByUserOrganizationId(userOrganizationIds,campaignId);
        const mailboxes = await this.mailService.getMailboxByUserOrganizationIds(userOrganizationIds,campaignId);

        for(const linkedinAccount of linkedinAccounts){
            totalLinkedinConnectionCapacity += linkedinAccount.dailyConnectionCapacity;
            totalLinkedinMessagesCapacity += linkedinAccount.dailyMessageCapacity;
        }

        for(const mailbox of mailboxes){
            totalEmailCapacity += mailbox.dailyCapacity;
        }

        return {
            ...campaignStatistics,
            totalLinkedinConnectionCapacity,
            totalLinkedinMessagesCapacity,
            totalEmailCapacity
        }
    }
}
