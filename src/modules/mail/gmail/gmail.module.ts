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
import { CampaignV2Module } from "src/modules/campaign-v2/campaigns.module";
import { MeassageStorageModule } from "../meassage-storage/meassage-storage.module";
import { GeneratedEmailManagementModule } from "src/modules/generated-email-management/generatedMessageManagement.module";
@Module({
    imports: [
        forwardRef(() => MailModule),
        TypeOrmModule.forFeature([History]),
        CampaignV2Module,
        forwardRef(()=>MeassageStorageModule),
        forwardRef(()=>GeneratedEmailManagementModule)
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