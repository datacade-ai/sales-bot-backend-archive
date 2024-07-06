import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { Mailbox } from './entities/mailbox.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MailboxDto } from './dto/mail.dto';
import { User } from '../home/redacted/user.entity';
import { GmailService } from './gmail/gmail.service';

@Injectable()
export class MailService {

    constructor(
        @InjectRepository(Mailbox)
        private readonly mailboxRepository: Repository<Mailbox>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>
    ) {}

    async createMailbox(mailboxDto: MailboxDto): Promise<Mailbox> {
        const user = await this.userRepository.findOne({where:{email:mailboxDto.email}});
        
        if(!user){
            throw new Error('The mailbox you are trying to connect does not exist in the system. Please create an account first.');
        } 

        const existingMailbox = await this.mailboxRepository.findOne({where:{email:mailboxDto.email}});
        
        if(!existingMailbox){
            mailboxDto.userId = user.id;
            mailboxDto.createdBy = user.id;
    
            const mailbox = this.mailboxRepository.create(mailboxDto);
    
            return await this.mailboxRepository.save(mailbox);
        } else {
            mailboxDto.userId = user.id;
            mailboxDto.createdBy = user.id;

            await this.mailboxRepository.update(existingMailbox.id, mailboxDto);

            return existingMailbox;
        }
    }

    async findMailboxByEmail(email: string): Promise<Mailbox> {
        return await this.mailboxRepository.findOne({
            where: { email }
        });
    }

    async updateMailbox(mailbox: Mailbox): Promise<Mailbox> {
        const newMailbox = this.mailboxRepository.merge(mailbox); 
        return  await this.mailboxRepository.save(newMailbox);
    }

    async getMailboxes(userId:number): Promise<Mailbox[]> {
        return await this.mailboxRepository.find({
            where: { userId }
        });
    }
}
