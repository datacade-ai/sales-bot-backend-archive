import { Module } from "@nestjs/common";
import { MailModule } from "../mail/mail.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScheduledMail } from "./entity/schedule-mail.entity";
import { ScheduleMailService } from "./service/schedule-mail.service";
import { ScheduleMailRepository } from "./repository/schedule-mail.repository";
import { LeadManagementModule } from "../lead-management/leadManagement.module";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            ScheduledMail
        ]),
       MailModule,
       LeadManagementModule
    ],
    controllers: [],
    providers: [
        ScheduleMailService,
        ScheduleMailRepository
    ]
})
export class ScheduleMailModule {}
