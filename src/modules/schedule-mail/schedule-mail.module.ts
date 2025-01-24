import { Module } from "@nestjs/common";
import { MailModule } from "../mail/mail.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScheduledMail } from "./entity/schedule-mail.entity";
import { ScheduleMailService } from "./service/schedule-mail.service";
import { ScheduleMailRepository } from "./repository/schedule-mail.repository";
import { LeadManagementModule } from "../lead-management/leadManagement.module";
import { CommunicationModule } from "../communication/communication.module";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            ScheduledMail
        ]),
       MailModule,
       LeadManagementModule,
       CommunicationModule
    ],
    controllers: [],
    providers: [
        ScheduleMailService,
        ScheduleMailRepository
    ]
})
export class ScheduleMailModule {}
