// import { forwardRef, Module } from '@nestjs/common';
// import { AiCommunicationService } from './aiCommunication.service';
// import { GenerateEmailService } from './generateEmail.service';
// import { GeneratedEmailManagementModule } from '../generated-email-management/generatedMessageManagement.module';
// import { TypeOrmModule } from '@nestjs/typeorm';
// import { Approch } from './entities/approch.entity';
// import { AiCommunicationController } from './aiCommunication.controller';
// import { CampaignV2Module } from '../campaign-v2/campaigns.module';
// import { ToneEntity } from './entities/tone.entity';
// import { PersonalityEntity } from './entities/personality.entity';
// import { PersonalityRepository } from './repository/personality.repository';
// import { ToneRepository } from './repository/tone.repository';
// import { PersonalityService } from './service/personality.service';
// import { ToneService } from './service/tone.service';
// import { LanguageEntity } from './entities/language.entity';
// import { LanguageRepository } from './repository/language.repository';
// import { LanguageService } from './service/language.service';
// import { LeadManagementModule } from '../lead-management/leadManagement.module';
// import { LinkedinMessagesModule } from '../linkedin-messages/linkedin-messages.module';

// @Module({
//     imports: [
//         GeneratedEmailManagementModule,
//         TypeOrmModule.forFeature([
//             Approch,
//             ToneEntity,
//             PersonalityEntity,
//             LanguageEntity
//         ]),
//         forwardRef(()=>CampaignV2Module),
//         forwardRef(()=>LeadManagementModule),
//         LinkedinMessagesModule
//     ],
//     controllers: [AiCommunicationController],
//     providers: [
//         AiCommunicationService,
//         GenerateEmailService,
//         ToneService,
//         PersonalityService,
//         LanguageService,
//         PersonalityRepository,
//         ToneRepository,
//         LanguageRepository,
//     ],
//     exports: [ AiCommunicationService ],
// })
// export class AiCommunicationModule {}
