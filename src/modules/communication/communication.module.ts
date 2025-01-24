import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationEntity } from './entity/communication.entity';
import { CommunicationRepository } from './repository/communication.repository';
import { CommunicationService } from './service/communication.service';
import { ContentModule } from '../content/content.module';
import { CommunicationController } from './controller/communication.controller';


@Module({
    imports: [
        TypeOrmModule.forFeature([
            CommunicationEntity
        ]),
        ContentModule
    ],
    controllers: [
        CommunicationController  
    ],
    providers: [
        CommunicationService,
        CommunicationRepository,
    ],
    exports: [ CommunicationService ],
})
export class CommunicationModule {}