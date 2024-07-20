import { Module } from "@nestjs/common";
import { GmailService } from "./gmail.service";
import { GCloudProvider } from "./gcloude.service";
import { GmailHistoryProvider } from "./history.service";
import { GoogleStrategy } from "./google.strategy";
import { SessionSerializer } from "./google.serializer";
import { MailModule } from "../mail.module";
import { forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import {History} from "./entities/history.entity";
import { CampaignModule } from "src/modules/campaigns/campaigns.module";
@Module({
    imports: [
        forwardRef(() => MailModule),
        TypeOrmModule.forFeature([History]),
        CampaignModule
    ],
    controllers: [],
    providers: [
        GmailService,
        GCloudProvider,
        GmailHistoryProvider,
        GoogleStrategy,
        SessionSerializer
    ],
    exports: [
        GmailService,
        GCloudProvider,
        GmailHistoryProvider,
        GoogleStrategy,
        SessionSerializer
    ]
})
export class GmailModule {}