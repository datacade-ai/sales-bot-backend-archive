import { Injectable, Inject, forwardRef, Logger} from '@nestjs/common';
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
import { Events } from 'src/events/events.enum';
import { UpdateMailboxDto } from './dto/update-mailbox.dto';
import { Cron } from '@nestjs/schedule';
import { CronExpression } from '@nestjs/schedule';
import { GmailHistoryProvider } from './gmail/history.service';
import { MailServiceFactory } from './mail-service-factory';
import { OnEvent } from '@nestjs/event-emitter';
import { MailboxHealthService } from '../mailbox-health/mailboxHealth.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MailService {

    private readonly logger = new Logger(MailService.name);

    constructor(
        @InjectRepository(MailboxAccount)
        private readonly mailboxAccountRepository: Repository<MailboxAccount>,

        @Inject(forwardRef(() => ThreadManagerService))
        private readonly threadManagerService: ThreadManagerService,

        private readonly mailboxAccountRepositoryService: MailboxAccountRepository,

        @Inject(forwardRef(() => GmailHistoryProvider))
        private readonly gmailHistoryProvider: GmailHistoryProvider,

        private readonly mailServiceFactory: MailServiceFactory,

        private readonly mailboxHealthService: MailboxHealthService,

        private readonly configService:ConfigService
    ) {}

    async validateMailboxesForUserOrganization(mailboxIds: number[], permittedUserOrganizationIds: number[]): Promise<boolean> {
        const mailboxes = await this.mailboxAccountRepositoryService.findMailboxesByUserOrganizationIdAndIds(permittedUserOrganizationIds,mailboxIds)
        return mailboxes.length === mailboxIds.length;
    }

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

        const gmailService = this.mailServiceFactory.getMailServiceProvider(newMailboxAccount);
        if (newMailboxAccount.host === Hosts.GMAIL) {
            const { historyId } = await gmailService.watchLabel();
            
            await this.gmailHistoryProvider.commitHistory({
                emailAddress: newMailboxAccount.email,
                historyId: parseInt(historyId)
            });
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

    async updateLastPlacementTestDate(mailboxAccountId:number){
        return this.mailboxAccountRepository.update(mailboxAccountId, {
            lastPlacementTestDate: new Date()
        });
    }

    @OnEvent(Events.UPDATE_MAILBOX)
    async updateMailBoxById(payload: UpdateMailboxDto) {
        await this.mailboxAccountRepository.update(payload.id,payload.mailboxAccountUpdate)
    }

    async getMailboxesByUserOrganizationIdsAndOrganization( userOrganizationIds:number[], organizationId:number ): Promise<MailboxAccount[]> {
        return this.mailboxAccountRepositoryService.findByUserOrganizationIdsAndOrganization(userOrganizationIds,organizationId)
    }

    async getMailboxesByUserOrganizationId(userOrganizationId:number, campaignId:number): Promise<MailboxAccount[]> {
        return this.mailboxAccountRepositoryService.findByUserOrganizationId(userOrganizationId, campaignId)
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
            where: { id },
            relations:{
                baseColumn:true
            }
        });
        if (!mailbox) {
            throw new Error('Mailbox not found');
        }
        await this.threadManagerService.validateMailboxes([ mailbox.id ],mailbox.baseColumn.userOrganizationId);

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

  @Cron(CronExpression.EVERY_12_HOURS)
  async refreshHistoryForGmailAccounts() {
    const gmailAccounts = await this.getAllGmailAccounts();

    for (const gmailAccount of gmailAccounts) {
      try {
        this.logger.debug(`Refreshing history for account: ${gmailAccount.email}`);
        const gmailService = this.mailServiceFactory.getMailServiceProvider(gmailAccount);
        const { historyId } = await gmailService.watchLabel();
        await this.gmailHistoryProvider.commitHistory({
          emailAddress: gmailAccount.email,
          historyId: parseInt(historyId)
        });
      } catch (error) {
        this.logger.error(`Failed to refresh history for account ${gmailAccount.email}:`, error);
        continue;
      }
        }
    }

    async verifyStatus(mailboxAccount: MailboxAccount) {
        const updatedMailboxAccount = await this.mailboxHealthService.checkMailboxHealth(mailboxAccount.email);
        
        await this.mailboxAccountRepository.update(mailboxAccount.id, {
            isDmarcVerified: updatedMailboxAccount.isDmarcVerified,
            isSpfVerified: updatedMailboxAccount.isSpfVerified,
            isDkimVerified: updatedMailboxAccount.isDkimVerified
        });
        
        return mailboxAccount;
    }

    async getMailboxesForPlacementTest(){
        const limit = this.configService.get("TESTING_EMAIL_LIMIT") || 50;
        const query = this.mailboxAccountRepository.createQueryBuilder("mailbox")
        .where("mailbox.lastPlacementTestDate IS NULL")
        .orWhere("mailbox.lastPlacementTestDate IS NOT NULL AND (SELECT COUNT(distinct id) FROM email_threads thread WHERE thread.mailboxAccountId = mailbox.id AND thread.createdAt > mailbox.lastPlacementTestDate) >= :limit", { limit })
        .getMany();
        return query;
    }
}
