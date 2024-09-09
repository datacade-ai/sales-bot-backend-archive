import { Injectable,Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { EmailThreadCommunication } from "./entities/emailSentRec.entity";
import { EmailThreads } from "./entities/emailThread.entity";
import { EmailSentRecDto } from "./dto/emailSentRec.dto";
import { EmailThreadDto } from "./dto/emailThread.dto";
import { Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { EventEmitter2 } from "@nestjs/event-emitter";
@Injectable()
export class EmailStorage{

    private logger: Logger = new Logger(EmailStorage.name);

    constructor(
        @InjectRepository(EmailThreadCommunication)
        private readonly emailSentRecRepository: Repository<EmailThreadCommunication>,

        @InjectRepository(EmailThreads)
        private readonly emailThreadRepository: Repository<EmailThreads>,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2
    ){}

    @OnEvent(Events.EMAIL_SENT)
    async createThread(threadDto: EmailThreadDto): Promise<EmailThreads>{
        const thread = this.emailThreadRepository.create(threadDto);
        const savedThread = await this.emailThreadRepository.save(thread);

        this.eventEmitter.emit(Events.SCHEDULE_FOLLOWUP, threadDto.generatedMessage.id);
        return savedThread;
    }

    async createSentRec(sentRecDto: EmailSentRecDto): Promise<EmailThreadCommunication>{
        const sentRec = this.emailSentRecRepository.create(sentRecDto);
        const existingThread = this.getThread(sentRecDto.threadId);

        const existingMessage = await this.emailSentRecRepository.findOne({where: {messageId: sentRecDto.messageId}});
        
        if (!existingThread) {
            this.logger.debug(`Message not saved to db: thread does not exist. ThreadId: ${sentRecDto.threadId}`);
            return null;
        }
        
        if (existingMessage) {
            this.logger.debug(`Message not saved to db: message already exists. MessageId: ${sentRecDto.messageId}`);
            return null;
        }

        const newMessage = await this.emailSentRecRepository.save(sentRec);
        this.updateLastInteractedAt(sentRecDto.threadId, newMessage.createdAt);
        return newMessage;
    }

    async getThread(threadId: string): Promise<EmailThreads>{
        return await this.emailThreadRepository.findOne({
            where: {threadId},
            relations:['mailboxAccount','generatedMessage']
        });
    }

    async updateLastInteractedAt(threadId: string, lastInteractedAt: Date): Promise<void> {
        await this.emailThreadRepository.update({
            threadId: threadId
        }, {
            lastInteractedAt: lastInteractedAt
        });
    }
}
