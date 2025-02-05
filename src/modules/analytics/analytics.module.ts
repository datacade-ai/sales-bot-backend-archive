import { Module } from '@nestjs/common';
import { LinkedinModule } from '../linkedin/linkedin.module';
import { MailModule } from '../mail/mail.module';
import { AnalyticsService } from './service/analytics.service';
import { AnalyticsController } from './controller/analytics.controller';
import { CampaignV2Module } from '../campaign-v2/campaigns.module';

@Module({
    providers: [
        AnalyticsService
    ],
    controllers: [
        AnalyticsController
    ],
    imports: [
        LinkedinModule,
        MailModule,
        CampaignV2Module
    ]
})
export class AnalyticsModule {}
