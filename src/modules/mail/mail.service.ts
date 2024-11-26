import { Injectable, Inject, forwardRef} from '@nestjs/common';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MailboxAccountDto } from './dto/mail.dto';
import { Hosts } from './entities/mailHosts.enum';
import { ThreadManagerService } from './meassage-storage/threadManager.service';
import { Organizations } from '../organization/entities/organization.entity';
import { SetMailboxActiveDto } from './dto/mailbox-active.dto';
import { MailboxStatus } from './dto/mailbox-status.dto';
import { MailboxAccountRepository } from './services/mail-account.repository';
import { GmailService } from './gmail/gmail.service';
import { IEmailServerAPI } from './interfaces/EmailServerAPI.interface';

@Injectable()
export class MailService {

    constructor(
        @InjectRepository(MailboxAccount)
        private readonly mailboxAccountRepository: Repository<MailboxAccount>,

        @Inject(forwardRef(() => ThreadManagerService))
        private readonly threadManagerService: ThreadManagerService,

        private readonly mailboxAccountRepositoryService: MailboxAccountRepository,

        @Inject(forwardRef(() => GmailService))
        private readonly gmailService: IEmailServerAPI
    ) {}

    async createMailbox(mailboxAccountDto: MailboxAccountDto): Promise<MailboxAccount> {
        let newMailboxAccount:MailboxAccount;
        const existingMailbox = await this.mailboxAccountRepository.findOne({ where: { email: mailboxAccountDto.email,host:mailboxAccountDto.host } });
        if (!existingMailbox) {
            const mailboxAccount = this.mailboxAccountRepository.create(mailboxAccountDto);
            newMailboxAccount = await this.mailboxAccountRepository.save(mailboxAccount)
        } else {
            await this.mailboxAccountRepository.update(existingMailbox.id, mailboxAccountDto);
            newMailboxAccount = await this.mailboxAccountRepository.findOne({where: {id:existingMailbox.id}})
        }

        if (mailboxAccountDto.host === Hosts.GMAIL) {
            await this.gmailService.setCredentials(newMailboxAccount.id.toString());
            await this.gmailService.watchLabel();
        }
        
        return newMailboxAccount;
    }

    async findMailboxByEmail(email: string,host?:Hosts): Promise<MailboxAccount> {
        return this.mailboxAccountRepository.findOne({
            where: { email,host }
        });
    }

    async findMailboxById(id: number,host?:Hosts): Promise<MailboxAccount> {
        return this.mailboxAccountRepository.findOne({
            where: { id,host }
        });
    }

    async updateMailbox(mailboxAccount: MailboxAccount): Promise<MailboxAccount> {
        const existingMailbox = await this.mailboxAccountRepository.findOne({ where: { id: mailboxAccount.id } });
        const newMailbox = this.mailboxAccountRepository.merge(mailboxAccount, existingMailbox); 
        return this.mailboxAccountRepository.save(newMailbox);
    }

    async getMailboxesByUserOrganizationIdsAndOrganization( userOrganizationIds:number[], organizationId:number ): Promise<MailboxAccount[]> {
        return this.mailboxAccountRepositoryService.findByUserOrganizationIdsAndOrganization(userOrganizationIds,organizationId)
    }

    async getMailboxesByUserOrganizationId(userOrganizationId:number): Promise<MailboxAccount[]> {
        return this.mailboxAccountRepositoryService.findByUserOrganizationId(userOrganizationId)
    }

    async getMailboxes(organizationId:number): Promise<MailboxAccount[]> {
        const mailboxes = await this.mailboxAccountRepository.createQueryBuilder("mailbox")
        .leftJoinAndSelect("mailbox.organization","organization")
        .where("organization.id = :organizationId", { organizationId })
        .select([
            "mailbox.id",
            "mailbox.email",
            "mailbox.host",
            "mailbox.dailyCapacity",
            "mailbox.health",
            "mailbox.isActive",
            "mailbox.status"
        ])
        .getMany();
    
        return mailboxes
    }

    async getMailboxById(id: number): Promise<MailboxAccount> {
        return this.mailboxAccountRepository.findOne({
            where: { id },
            relations: ["organization"]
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

    async setMailboxSignature(organization:Organizations,id: number, signature: string) {
    const mailbox = await this.getMailboxById(id);

    if (!mailbox) {
        throw new Error('Mailbox not found');
    }
    
    if (mailbox.organization.id !== organization.id) {
        throw new Error('User does not have access to this mailbox');
    }

    mailbox.signature = signature;
    return {message:"signature set"}
    }

    async setMailboxActive(organization:Organizations,setMailboxActiveDto:SetMailboxActiveDto) {
        const mailbox = await this.mailboxAccountRepository.findOne({
            where: {
                id: setMailboxActiveDto.id,
                organizationId: organization.id
            }
        });

        if (!mailbox) {
            throw new Error('Mailbox not found');
        }
        
        mailbox.isActive = setMailboxActiveDto.isActive;
        return this.mailboxAccountRepository.save(mailbox);
    }  

    async updateStatus(id:number,status:MailboxStatus){
        const mailbox = await this.mailboxAccountRepository.findOne({
            where: { id }
        });
        mailbox.status = status;
        return this.mailboxAccountRepository.save(mailbox);
    }

    async getAllGmailAccounts() {
        return this.mailboxAccountRepositoryService.findAllGmailAccounts()
    }
}
