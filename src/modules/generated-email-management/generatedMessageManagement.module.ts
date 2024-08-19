import { forwardRef, Module } from '@nestjs/common';
import { LeadManagementModule } from '../lead-management/leadManagement.module';
import { CampaignV2Module } from '../campaign-v2/campaigns.module';
import { GeneratedMessageController } from './generatedMessage.controller';
import { GeneratedMessageService } from './generatedMessage.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GenerateMessage } from './entities/generateMessage.entity';
import { SchedulingService } from './scheduling.service';
import { SendingSchedule } from './entities/sendingSchedule.entity';
import { MeassageStorageModule } from '../mail/meassage-storage/meassage-storage.module';
import { MailModule } from '../mail/mail.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            GenerateMessage,
            SendingSchedule
        ]),
        LeadManagementModule,
        CampaignV2Module,
        MeassageStorageModule,
        forwardRef(()=>MailModule)
    ],
    controllers: [GeneratedMessageController],
    providers: [GeneratedMessageService,SchedulingService],
    exports: [GeneratedMessageService]
})
export class GeneratedEmailManagementModule {}
