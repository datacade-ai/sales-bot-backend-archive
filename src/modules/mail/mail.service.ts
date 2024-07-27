import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MailboxAccountDto } from './dto/mail.dto';
import { User } from '../home/redacted/user.entity';
import { GmailService } from './gmail/gmail.service';
import { Hosts } from './entities/mailHosts.enum';

@Injectable()
export class MailService {

    constructor(
        @InjectRepository(MailboxAccount)
        private readonly mailboxAccountRepository: Repository<MailboxAccount>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>
    ) {}

    async createMailbox(mailboxAccountDto: MailboxAccountDto): Promise<MailboxAccount> {
        const user = await this.userRepository.findOne({ where: { email: mailboxAccountDto.email } });
        
        if (!user) {
          throw new Error('The mailbox you are trying to connect does not exist in the system. Please create an account first.');
        }
    
        const existingMailbox = await this.mailboxAccountRepository.findOne({ where: { email: mailboxAccountDto.email,host:mailboxAccountDto.host } });
    
        if (!existingMailbox) {
            mailboxAccountDto.userId = user.id;
            mailboxAccountDto.createdBy = user.id;
            const mailboxAccount = this.mailboxAccountRepository.create(mailboxAccountDto);
            return await this.mailboxAccountRepository.save(mailboxAccount);
        } else {
            await this.mailboxAccountRepository.update(existingMailbox.id, mailboxAccountDto);
            return await this.mailboxAccountRepository.findOne({where: {id:existingMailbox.id}});
        }
      }

    async findMailboxByEmail(email: string,host?:Hosts): Promise<MailboxAccount> {
        return await this.mailboxAccountRepository.findOne({
            where: { email,host }
        });
    }

    async findMailboxById(id: number,host?:Hosts): Promise<MailboxAccount> {
        return await this.mailboxAccountRepository.findOne({
            where: { id,host }
        });
    }

    async updateMailbox(mailboxAccount: MailboxAccount): Promise<MailboxAccount> {
        const newMailbox = this.mailboxAccountRepository.merge(mailboxAccount); 
        return  await this.mailboxAccountRepository.save(newMailbox);
    }

    async getMailboxes(userId:number): Promise<MailboxAccount[]> {
        return await this.mailboxAccountRepository.find({
            where: { userId }
        });
    }
}
