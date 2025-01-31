import { Injectable, Inject, forwardRef, Logger, BadRequestException} from '@nestjs/common';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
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
import { format } from 'date-fns';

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
            const mailboxEntityToUpdate : Partial<MailboxAccount> = {...mailboxAccountDto,isDeleted:false}
            await this.mailboxAccountRepository.update(existingMailbox.id, mailboxEntityToUpdate);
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

    async getMailboxesByUserOrganizationId(campaignId:number): Promise<MailboxAccount[]> {
        return this.mailboxAccountRepositoryService.findByUserOrganizationId(campaignId)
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
            relations: ["organization", "campaignMailboxes", "campaignMailboxes.campaign"]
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
        .orWhere("(SELECT COUNT(distinct id) FROM communications c WHERE c.mailbox_id = mailbox.id AND c.created_at > mailbox.lastPlacementTestDate AND c.is_incoming = false) >= :limit", { limit })
        .getMany();
        return query;
    }

    async getValidMailboxes(campaignId: number) {
        const mailboxes = await this.getMailboxesByUserOrganizationId(campaignId);
        return mailboxes.filter(mailbox => mailbox.isActive)
            .filter(mailbox => mailbox.dailyCapacity > 0)
            .filter(mailbox => mailbox.status === MailboxStatus.ACTIVE);
    }

    private check(array: number[], message: string) {
        if (array.length === 0) {
            throw new BadRequestException(message);
        }
    }

    private async checkIfMailboxWithNoCommunication(mailboxesIds: number[]){
        const mailboxes = await this.mailboxAccountRepository.find({
            where:{
                id:In(mailboxesIds)
            },
            relations:{
                communications:true
            }
        })

        return mailboxes.filter(mailbox => mailbox.communications.length === 0);
    }

    async validateMailboxes(mailboxesIds: number[], userOrganizationId: number) {

        const mailboxesWithNoCommunication = await this.checkIfMailboxWithNoCommunication(mailboxesIds);

        if(mailboxesWithNoCommunication.length > 0){
            return mailboxesWithNoCommunication.map(mailbox => mailbox.id);
        }

        const recentlyUsedMailboxes = await this.recentlyUsedMailboxes(userOrganizationId);
        mailboxesIds = mailboxesIds.filter(mailboxId => !recentlyUsedMailboxes.includes(mailboxId));

        this.logger.log("recently used mailboxes: ", recentlyUsedMailboxes.length);
        this.check(mailboxesIds, "All your mailboxes are recently used! please wait and try again later. You can also schedule your emails");
        const mailboxesIdsWRTCapacity = await this.checkCapacity(mailboxesIds);
        this.check(mailboxesIdsWRTCapacity, "All your mailboxes are at full capacity! please wait and try again later. You can also schedule your emails");

        return mailboxesIdsWRTCapacity;
    }

    async getNextMailbox(userOrganizationId: number, campaignId: number): Promise<MailboxAccount> {
        let mailboxes = await this.getValidMailboxes(campaignId);
        const mailboxesIds = mailboxes.map(mailbox => mailbox.id);

        this.check(mailboxesIds, "No available mailboxes! please add new mailboxes or activate existing ones!");

        const validMailboxes = await this.validateMailboxes(mailboxesIds, userOrganizationId);

        const mailboxIdSelected = this.selectRandomFromArray(validMailboxes);
        return this.getMailboxById(mailboxIdSelected);
    }

    private selectRandomFromArray<T>(array: T[]): T {
        return array[Math.floor(Math.random() * array.length)];
    }

    async checkCapacity(mailboxIds: number[]) {
        const mailboxesUsedQuery = this.mailboxAccountRepository
            .createQueryBuilder('mailbox')
            .select('mailbox.id', 'mailboxId')
            .leftJoin('mailbox.communications', 'communications')
            .where('mailbox.id IN (:...mailboxIds)', { mailboxIds })
            .andWhere('DATE(communications.createdAt) = current_date')
            .andWhere('communications.isIncoming = :isIncoming', { isIncoming: false })
            .groupBy('mailbox.id');

        const mailboxRecentlyUsed = await mailboxesUsedQuery.getCount();
        this.logger.log(`mailboxes used today: ${mailboxRecentlyUsed}`);
        if (mailboxRecentlyUsed === 0) {
            return mailboxIds;
        }

        const capacityUsed = await mailboxesUsedQuery
            .having('COUNT(communications.id) < mailbox.dailyCapacity')
            .getRawMany();
        
        return capacityUsed.map(mailbox => mailbox.mailboxId) as number[];
    }

    async recentlyUsedMailboxes(userOrganizationId: number) {
        const currentTime = new Date();
        const minutes = 5;
        const compareDate = format(new Date(currentTime.getTime() - minutes * 60000), 'yyyy-MM-dd HH:mm:ss.SSSSSS');

        const recentlyUsedQuery = this.mailboxAccountRepository
            .createQueryBuilder('mailbox')
            .leftJoin('mailbox.communications', 'communications')
            .select('mailbox.id', 'mailboxId')
            .where('mailbox.baseColumn.userOrganizationId = :userOrganizationId', { userOrganizationId })
            .andWhere('communications.createdAt > :date', { date: compareDate })
            .andWhere('communications.isIncoming = :isIncoming', { isIncoming: false })
            .groupBy('mailbox.id');

        const recentlyUsed = await recentlyUsedQuery.getRawMany();
        return recentlyUsed.map(mailbox => mailbox.mailboxId) as number[];
    }

    async deleteMailbox(mailboxId: number){
        return this.mailboxAccountRepository.update(mailboxId, {
            isDeleted: true
        });
    }

    async getCampaignCount(mailboxId: number){
        const mailbox = await this.getMailboxById(mailboxId)
        const campaigns = mailbox.campaignMailboxes.map(campaign => {
            return {
                name:campaign.campaign.name,
                id:campaign.campaign.id
            }
        })
        return campaigns
    }
}
