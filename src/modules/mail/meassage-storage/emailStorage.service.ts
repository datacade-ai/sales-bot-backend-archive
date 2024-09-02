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

@Injectable()
export class EmailStorage{

    private logger: Logger = new Logger(EmailStorage.name);

    constructor(
        @InjectRepository(EmailThreadCommunication)
        private readonly emailSentRecRepository: Repository<EmailThreadCommunication>,

        @InjectRepository(EmailThreads)
        private readonly emailThreadRepository: Repository<EmailThreads>
    ){}

    @OnEvent(Events.EMAIL_SENT)
    async createThread(threadDto: EmailThreadDto): Promise<EmailThreads>{
        const thread = this.emailThreadRepository.create(threadDto);
        return await this.emailThreadRepository.save(thread);
    }

    async createSentRec(sentRecDto: EmailSentRecDto): Promise<EmailThreadCommunication>{
        const sentRec = this.emailSentRecRepository.create(sentRecDto);
        const existingThread = this.getThread(sentRecDto.threadId);
        const existingMessage = await this.emailSentRecRepository.findOne({where: {messageId: sentRecDto.messageId}});
        if(!existingThread || existingMessage){
            this.logger.debug('message not saved to db thread does not exist or message already exists');
            return null;
        } else {
            return await this.emailSentRecRepository.save(sentRec);
        }
    }

    async getThread(threadId: string): Promise<EmailThreads>{
        return await this.emailThreadRepository.findOne({
            where: {threadId},
            relations:['mailboxAccount','generatedMessage']
        });
    }
}
