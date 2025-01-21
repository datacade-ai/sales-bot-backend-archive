import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Communication } from './entity/communication.entity';
import { CommunicationRepository } from './repository/communication.repository';
import { CommunicationService } from './service/communication.service';
import { ContentModule } from '../content/content.module';


@Module({
    imports: [
        TypeOrmModule.forFeature([
            Communication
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