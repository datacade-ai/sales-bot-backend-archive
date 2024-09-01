import { Injectable, Inject, forwardRef, ForbiddenException } from '@nestjs/common';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MailboxAccountDto } from './dto/mail.dto';
import { User } from '../home/redacted/user.entity';
import { Hosts } from './entities/mailHosts.enum';
import { Organization } from '../organization/entities/organization.entity';
import { ThreadManagerService } from './meassage-storage/threadManager.service';

@Injectable()
export class MailService {

    constructor(
        @InjectRepository(MailboxAccount)
        private readonly mailboxAccountRepository: Repository<MailboxAccount>,

        @InjectRepository(User)
        private readonly userRepository: Repository<User>,

        @Inject(forwardRef(() => ThreadManagerService))
        private readonly threadManagerService: ThreadManagerService,
    ) {}

    async createMailbox(mailboxAccountDto: MailboxAccountDto): Promise<MailboxAccount> {
        const existingMailbox = await this.mailboxAccountRepository.findOne({ where: { email: mailboxAccountDto.email,host:mailboxAccountDto.host } });
        if (!existingMailbox) {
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
        const existingMailbox = await this.mailboxAccountRepository.findOne({ where: { id: mailboxAccount.id } });
        const newMailbox = this.mailboxAccountRepository.merge(mailboxAccount, existingMailbox); 
        return await this.mailboxAccountRepository.save(newMailbox);
    }

    async getMailboxes(organizationId:number): Promise<MailboxAccount[]> {
        return await this.mailboxAccountRepository.find({
            where: { organization:{ id: organizationId } }
        });
    }

    async getMailboxById(id: number): Promise<MailboxAccount> {
        return await this.mailboxAccountRepository.findOne({
            where: { id }
        });
    }

    async getMailboxAndValidate(id: number): Promise<MailboxAccount> {
        const mailbox = await this.mailboxAccountRepository.findOne({
            where: { id }
        });
        if (!mailbox) {
            throw new Error('Mailbox not found');
        }

        const threadCount = await this.threadManagerService.countThreadsByMailbox(mailbox.id);

        if (threadCount >= mailbox.dailyCapacity) {
            return null;
        }

        return mailbox;
    }
}
