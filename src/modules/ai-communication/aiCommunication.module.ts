import { Module } from '@nestjs/common';
import { AiCommunicationService } from './aiCommunication.service';

@Module({
    imports: [],
    controllers: [],
    providers: [AiCommunicationService],
    exports: [],
})
export class AiCommunicationModule {}
