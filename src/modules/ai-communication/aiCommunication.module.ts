import { forwardRef, Module } from '@nestjs/common';
import { AiCommunicationService } from './aiCommunication.service';
import { GenerateEmailService } from './generateEmail.service';
import { GeneratedEmailManagementModule } from '../generated-email-management/generatedMessageManagement.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Approch } from './entities/approch.entity';
import { AiCommunicationController } from './aiCommunication.controller';
import { CampaignV2Module } from '../campaign-v2/campaigns.module';

@Module({
    imports: [
        GeneratedEmailManagementModule,
        TypeOrmModule.forFeature([Approch]),
        forwardRef(()=>CampaignV2Module)
    ],
    controllers: [AiCommunicationController],
    providers: [AiCommunicationService,GenerateEmailService],
    exports: [ AiCommunicationService ],
})
export class AiCommunicationModule {}
