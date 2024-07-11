import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { MailboxAccount } from './entities/mailbox.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MailboxDto } from './dto/mail.dto';
import { User } from '../home/redacted/user.entity';
import { GmailService } from './gmail/gmail.service';

@Injectable()
export class MailService {

    constructor(
        @InjectRepository(MailboxAccount)
        private readonly mailboxRepository: Repository<MailboxAccount>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>
    ) {}

    async createMailbox(mailboxDto: MailboxDto): Promise<MailboxAccount> {
        const user = await this.userRepository.findOne({ where: { email: mailboxDto.email } });
        
        if (!user) {
          throw new Error('The mailbox you are trying to connect does not exist in the system. Please create an account first.');
        }
    
        const existingMailbox = await this.mailboxRepository.findOne({ where: { email: mailboxDto.email } });
    
        if (!existingMailbox) {
            mailboxDto.userId = user.id;
            mailboxDto.createdBy = user.id;
            const mailbox = this.mailboxRepository.create(mailboxDto);
            return await this.mailboxRepository.save(mailbox);
        } else {
            await this.mailboxRepository.update(existingMailbox.id, mailboxDto);
            return await this.mailboxRepository.findOne({where: {id:existingMailbox.id}});
        }
      }

    async findMailboxByEmail(email: string): Promise<MailboxAccount> {
        return await this.mailboxRepository.findOne({
            where: { email }
        });
    }

    async findMailboxById(id: number): Promise<MailboxAccount> {
        return await this.mailboxRepository.findOne({
            where: { id }
        });
    }

    async updateMailbox(mailbox: MailboxAccount): Promise<MailboxAccount> {
        const newMailbox = this.mailboxRepository.merge(mailbox); 
        return  await this.mailboxRepository.save(newMailbox);
    }

    async getMailboxes(): Promise<MailboxAccount[]> {
        return await this.mailboxRepository.find();
    }
}
