import { Module } from '@nestjs/common';
import { LinkedinMessagesService } from './linkedin-messages.service';
import { LinkedinMessagesRepository } from './repositories/linkedin-messages.repository';
import { LinkedinMessages } from './entities/linkedin-messages.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LinkedinModule } from '../linkedin/linkedin.module';
import { LinkedinConnectionService } from './linkedin-connection.service';
import { LinkedinConnectionsRepository } from './repositories/linkedin-connections.repository';
import { LinkedinConnections } from './entities/linkedin-connection.entity';
import { LinkedinMessagesController } from './linkedin-messages.controller';
import { LinkedinContentRepository } from './repositories/linkedin-content.repository';
import { LinkedinContentService } from './linkedin-content.service';
import { LinkedinContent } from './entities/linkedin-content.entity';
import { LeadManagementModule } from '../lead-management/leadManagement.module';
import { MeassageStorageModule } from '../mail/meassage-storage/meassage-storage.module';

@Module({
    imports: [TypeOrmModule.forFeature([
        LinkedinMessages,
        LinkedinConnections,
        LinkedinContent
    ]), 
    LinkedinModule,
    LeadManagementModule,
    MeassageStorageModule
    ],
    providers: [
        LinkedinMessagesService, 
        LinkedinMessagesRepository, 
        LinkedinConnectionService, 
        LinkedinConnectionsRepository,
        LinkedinContentService,
        LinkedinContentRepository
    ],
    exports: [LinkedinMessagesService, LinkedinContentService, LinkedinConnectionService],
    controllers: [LinkedinMessagesController]
})
export class LinkedinMessagesModule {}
