import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationEntity } from './entity/communication.entity';
import { CommunicationRepository } from './repository/communication.repository';
import { CommunicationService } from './service/communication.service';
import { ContentModule } from '../content/content.module';


@Module({
    imports: [
        TypeOrmModule.forFeature([
            CommunicationEntity
        ]),
        ContentModule
    ],
    controllers: [],
    providers: [
        CommunicationService,
        CommunicationRepository,
    ],
    exports: [ CommunicationService ],
})
export class CommunicationModule {}