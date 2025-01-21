import { forwardRef, Module } from "@nestjs/common";
import { MailModule } from "../mail/mail.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScheduledMail } from "./entity/schedule-mail.entity";
import { ScheduleMailService } from "./service/schedule-mail.service";
import { ScheduleMailRepository } from "./repository/schedule-mail.repository";


@Module({
    imports: [
        TypeOrmModule.forFeature([
            ScheduledMail
        ]),
        forwardRef(()=> MailModule),
    ],
    controllers: [],
    providers: [
        ScheduleMailService,
        ScheduleMailRepository
    ]
})
export class ScheduleMailModule {}
