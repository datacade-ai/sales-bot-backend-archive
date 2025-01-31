import { Module } from '@nestjs/common';
import { ContentService } from './content.service';
import { ContentController } from './content.controller';
import { AiCommunicationsService } from './ai-communications.service';
import { ContentRepository } from './repository/content.repository';
import { LanguageRepository } from './repository/language.repository';
import { ToneRepository } from './repository/tone.repository';
import { PersonalityRepository } from './repository/personality.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LanguageEntity } from './entities/language.entity';
import { ToneEntity } from './entities/tone.entity';
import { PersonalityEntity } from './entities/personality.entity';
import { ContentEntity } from './entities/content.entity';
import { ToneService } from './service/tone.service';
import { LanguageService } from './service/language.service';
import { PersonalityService } from './service/personality.service';
import { SqsService } from './sqs.service';
import { LeadManagementModule } from '../lead-management/leadManagement.module';

@Module({
  providers: [
    ContentService,
    ToneService,
    PersonalityService,
    LanguageService,
    AiCommunicationsService,
    
    ContentRepository,
    LanguageRepository,
    PersonalityRepository,
    ToneRepository,
    SqsService
  ],
  controllers: [ContentController],
  imports: [
    TypeOrmModule.forFeature([
      ContentEntity,
      LanguageEntity,
      PersonalityEntity,
      ToneEntity
    ]),
    LeadManagementModule
  ],
  exports: [AiCommunicationsService, ContentService]
})
export class ContentModule {}
