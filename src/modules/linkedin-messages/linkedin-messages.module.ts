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
@Module({
    imports: [TypeOrmModule.forFeature([
        LinkedinMessages,
        LinkedinConnections
    ]), LinkedinModule],
    providers: [
        LinkedinMessagesService, 
        LinkedinMessagesRepository, 
        LinkedinConnectionService, 
        LinkedinConnectionsRepository
    ],
    exports: [LinkedinMessagesService],
    controllers: [LinkedinMessagesController]
})
export class LinkedinMessagesModule {}
