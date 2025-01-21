// import { forwardRef, Module } from '@nestjs/common';
// import { LeadManagementModule } from '../lead-management/leadManagement.module';
// import { CampaignV2Module } from '../campaign-v2/campaigns.module';
// import { GeneratedMessageController } from './generatedMessage.controller';
// import { GeneratedMessageService } from './generatedMessage.service';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { GenerateMessage } from './entities/generateMessage.entity';
// import { SchedulingService } from './scheduling.service';
// import { MeassageStorageModule } from '../mail/meassage-storage/meassage-storage.module';
// import { MailModule } from '../mail/mail.module';
// import { ScheduledMessages } from './entities/scheduledMessages.entity';
// import { FollowupService } from './followup.service';
// import { Followups } from './entities/followup.entity';
// import { FollowupRepository } from './repository/followup.repository';
// import { LinkedinMessagesModule } from '../linkedin-messages/linkedin-messages.module';

// @Module({
//     imports: [
//         TypeOrmModule.forFeature([
//             GenerateMessage,
//             ScheduledMessages,
//             Followups
//         ]),
//         forwardRef(()=>LeadManagementModule),
//         forwardRef(()=>CampaignV2Module),
//         MeassageStorageModule,
//         forwardRef(()=>MailModule),
//         LinkedinMessagesModule
//     ],
//     controllers: [GeneratedMessageController],
//     providers: [
//         GeneratedMessageService,
//         SchedulingService,
//         FollowupService,
//         FollowupRepository
//     ],
//     exports: [GeneratedMessageService,FollowupService]
// })
// export class GeneratedEmailManagementModule {}
