import { BadRequestException, Injectable, Logger} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DeepPartial, FindOptionsRelations, In, Repository } from "typeorm";
import { Campaign, CampaignPlatform } from "./entities/campaigns.entity";
import { MainCampaignDto } from "./dto/main.dto";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { CommonUtils } from "src/utils/common-utils";
import { NotificationDto } from "../events/dto/notification.dto";
import { LeadNotificationDto } from "./dto/user-notification.dto";
import { CampaignEditDto } from "./dto/campaign-edit.dto";
import { ConfigService } from "@nestjs/config";
import { CampaignLeadGenerationDto } from "src/modules/content/dto/campaign-lead-generation.dto";
import { Cron } from "@nestjs/schedule";
import { CronExpression } from "@nestjs/schedule";
import { MailService } from "../mail/mail.service";
import { CampaignMailbox } from "./entities/campaign-mailbox.entity";
import { LeadSource } from "./enum/lead-source";
import { LeadUploadDto } from "./dto/lead-upload.dto";
import { LinkedinAccountService } from "../linkedin/linkedin-account.service";
import { LinkedinCampaign } from "../linkedin/entities/linkedin-campaign.entity";
import { CampaignRepository } from "./repository/campaign.repository";
import { LeadManagementService } from "../lead-management/platform/service/leadManagement.service";
import { CreateLeadListDto } from "../lead-management/platform/dto/create-lead-list.dto";

@Injectable()
export class CampaignsV2Service {

    logger = new Logger(CampaignsV2Service.name)
    isFindLeadsV2Enabled: boolean = this.configService.get('IS_FIND_LEADS_V2_ENABLED') === 'true';
    environment: string = this.configService.get('SENTRY_ENVIRONMENT','local');

    constructor(
        @InjectRepository(Campaign)
        private readonly campaignRepository: Repository<Campaign>,
        private readonly eventEmitter:EventEmitter2,
        private readonly configService: ConfigService,
        private readonly mailService:MailService,
        private readonly linkedinAccountService: LinkedinAccountService,
        private readonly campaignRepositoryService: CampaignRepository,
        private readonly leadManagementService: LeadManagementService   
    ) {}

    private async validateMailboxIds(mailboxIds:number[] , permittedUserOrganizationIds:number[]){
        const areMailboxesValid = await this.mailService.validateMailboxesForUserOrganization(mailboxIds,permittedUserOrganizationIds)

        if( ! areMailboxesValid ){
            throw new BadRequestException("Invalid mailbox ids")
        }
    }

    private async validateLinkedinAccounts(linkedinAccountIds:number[] , permittedUserOrganizationIds:number[]){
        
        const areLinkedinAccountsValid = await this.linkedinAccountService.validateLinkedinAccountsForUserOrganization(linkedinAccountIds,permittedUserOrganizationIds)

        if( ! areLinkedinAccountsValid ){
            throw new BadRequestException("Invalid linkedin account ids")
        }
    }

    private async findCampaginById(campaignId:number , relations:FindOptionsRelations<Campaign>){
        return this.campaignRepository.findOne({
          where:{
            id:campaignId
          },
          relations
        }).catch((error)=>{
          throw new BadRequestException(error)
        })
    }

    private findManualLeadCampaign( userOrganizationId:number , campaignId:number ){
        return this.campaignRepository.findOne({
            where: {
                id: campaignId,
                baseColumn: { userOrganizationId },
                leadSource: LeadSource.CSV
            },
            relations:{
                baseColumn:{
                    userOrganization: true
                }
            }
        })
    }

    private async getCurrentCampaignsByUserOrganizationIds( userOrganizationIds:number[] ){
        return this.campaignRepository.find({
            where: { 
                baseColumn: { userOrganizationId: In(userOrganizationIds) },
                isCurrent: true,
                isActive: true,
                isDeleted: false
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
    }

    private async campaignTransaction( userOrganizationId:number,permittedUserOrganizationIds:number[],dto:MainCampaignDto , queryRunner:CustomQueryRunner, parentId?:number){
        await this.validateMailboxIds(dto.campaignMailboxes,permittedUserOrganizationIds)
        
        // TODO: Remove hardcoded values and replace with the actual values
        dto.campaignDetails.pricePerYearUSD = 1000

        const platforms: CampaignPlatform[] = [];

        if (dto.campaignMailboxes.length > 0) {
            platforms.push(CampaignPlatform.EMAIL);
        }
        if (dto.campaignLinkedinAccounts?.length > 0) {
            platforms.push(CampaignPlatform.LINKEDIN);
        }

        const campaign = {
            ...dto.campaign,
            ...dto.campaignDetails,
            ...dto.campaignSettings,
            ...dto.searchParameters,
            approachInstructions: dto.campaignDetails.instructions,
            personParams: dto.peopleFilters,
            companyParams: dto.companiesFilters,
            isCurrent:true,
            leadSource: dto.leadSource,
            ...( parentId && { parentId } ),
            totalEstimatedLeads: dto.totalEstimatedLeads,
            campaignPlatforms: platforms
        } as unknown as Partial<Campaign>;

        const campaignWithUserOrganizationId = CommonUtils.addUserOrganizationId(campaign,userOrganizationId)
        const newCampaign = await queryRunner.create<Campaign>(Campaign,campaignWithUserOrganizationId);

        const campaignMailboxes = dto.campaignMailboxes.map(mailboxId => {
            const campaginMailbox:Partial<CampaignMailbox> = {
                mailboxId,
                campaignId: newCampaign.id
            }

            return campaginMailbox
        });
        
        let linkedinCampaigns:Partial<LinkedinCampaign>[] = []
        if(dto.campaignLinkedinAccounts?.length > 0){
            await this.validateLinkedinAccounts(dto.campaignLinkedinAccounts,permittedUserOrganizationIds)

            linkedinCampaigns = dto.campaignLinkedinAccounts.map(linkedinAccountId => {
                const linkedinCampaign:Partial<LinkedinCampaign> = {
                    linkedinAccountId,
                    campaignId: newCampaign.id
                }
                return linkedinCampaign
            });
        }

        await queryRunner.create<CampaignMailbox>(CampaignMailbox,campaignMailboxes as DeepPartial<CampaignMailbox>);
        await queryRunner.create<LinkedinCampaign>(LinkedinCampaign,linkedinCampaigns as DeepPartial<LinkedinCampaign>);
        
        return newCampaign;
    }

    async getCampaignWithDetails(campaignId:number){
        return this.campaignRepository.findOne({
            where:{ id:campaignId },
            relations:{
                baseColumn:{
                  userOrganization: {
                    organization: true
                }},
                tone: true,
                personality: true
            }
        }).catch((error)=>{
            throw new BadRequestException(error)
        })
    }
    
    async createCampaign( userOrganizationId:number,permittedUserOrganizationIds:number[],dto:MainCampaignDto){
        const queryRunner = new CustomQueryRunner()
        try {
            await queryRunner.startTransaction()
            const newCampaign = await this.campaignTransaction(userOrganizationId,permittedUserOrganizationIds,dto,queryRunner)
            await queryRunner.update<Campaign>(Campaign, { id: newCampaign.id }, { parentId: newCampaign.id });
            await queryRunner.commitTransaction()
            
            this.eventEmitter.emit(Events.CONNECT_CAMPAIGN_TO_WORKFLOW, {campaignId:newCampaign.id,workflowId:dto.workflowId})
            
            const createdCampaign = await this.getCampaignWithDetails(newCampaign.id)

            const payloadForAi:CampaignLeadGenerationDto = {
                campaign: createdCampaign,
                organizationId:createdCampaign.baseColumn.userOrganization.organization.id,
                isNewCampaign: true
            }

            this.eventEmitter.emit(Events.CREATED_CAMPAIGN_V2,payloadForAi)   

            return {
                message: "Campaign created successfully",
                campaignId: newCampaign.id
            }

        } catch (error) {
            queryRunner.rollbackTransaction()
            this.logger.error(error)
            throw new BadRequestException(error)
        } finally {
            await queryRunner.release()
        }
    }

    async editCampaign( userOrganizationIds:number[], campaignEditDto:CampaignEditDto ){
        const parentCampaign = await this.campaignRepository.findOne({
            where: { 
                id: campaignEditDto.parentId,
                baseColumn:{
                    userOrganizationId: In( userOrganizationIds )
                }
            },
            relations:{
                children: true
            },
            order:{
                children:{
                    createdAt: "DESC"
                }
            }
        })

        if(! parentCampaign){
            throw new BadRequestException("Parent campaign not found")
        }

        const queryRunner = new CustomQueryRunner()
        try {
            await queryRunner.startTransaction()
            await queryRunner.update<Campaign>(Campaign, { parentId: campaignEditDto.parentId }, { isCurrent: false, isActive: false });
            const newCampaign = await this.campaignTransaction( parentCampaign.baseColumn.userOrganizationId,userOrganizationIds,campaignEditDto.campaign,queryRunner,campaignEditDto.parentId )
            const { lastProcessedAt, totalEstimatedLeads, totalGeneratedLeads, totalConnectionAccepted, totalLinkedinReply } = parentCampaign.children[0]

            await queryRunner.update<Campaign>(Campaign, { id: newCampaign.id }, 
                {
                    lastProcessedAt,
                    totalEstimatedLeads,
                    totalGeneratedLeads,
                    totalConnectionAccepted,
                    totalLinkedinReply
                });

            await queryRunner.commitTransaction()

            const campaignCreated = await this.getCampaignWithDetails(newCampaign.id)
            
            if ( ! this.isFindLeadsV2Enabled ) {
                const payloadForAi = {
                    ...campaignCreated,
                    orgId: campaignCreated.baseColumn.userOrganization.organizationId,
                    companyName: campaignCreated.baseColumn.userOrganization.organization.name
                }
        
                this.eventEmitter.emit(Events.SEND_CAMPAIGN_TO_AI, payloadForAi );
            }

        } catch (error) {
            queryRunner.rollbackTransaction()
        } finally {
            await queryRunner.release()
        }
    }

    async getCampaignsForOrganization(userOrganizationIds:number[]) {

        const campaigns = await this.campaignRepository.find({
            where: {
              baseColumn:{
                userOrganizationId: In(userOrganizationIds)
              },
              isDeleted: false,
              isCurrent: true
            },
            order:{
                createdAt: "DESC"
            }
          });

          return campaigns;
    }

    async getCampaignById(campaignId: number) {
        return this.campaignRepository.findOne({
            where: { id: campaignId },
            relations:{
                baseColumn:{
                    userOrganization: true
                }
            }
        });
    }

    async getCampaignDetailsById(campaignId:number) {
        const campaign = await this.campaignRepository.findOne({
            where: { id: campaignId },
            relations:{
                tone: true,
                personality: true,
                campaignMailboxes: true,
                linkedinAccounts: true,
                workflows: true
            }
        });

        //TODO: Need to create a proper DTO for this
        delete campaign.personality.prompt
        delete campaign.tone.prompt

        return campaign
    }

    @Cron(CronExpression.EVERY_DAY_AT_1AM)
    async startProcess(){

        if (['local','development'].includes( this.environment )) {
            return;
        }

        const unprocessedCampaigns = await this.campaignRepository
            .createQueryBuilder('campaign')
            .leftJoinAndSelect('campaign.baseColumn.userOrganization', 'userOrganization')
            .where('DATE(campaign.lastProcessedAt) < DATE(:threshold)', { threshold: new Date().toISOString().split('T')[0] })
            .andWhere('campaign.isCurrent = true')
            .andWhere('campaign.isActive = true')
            .andWhere('campaign.isDeleted = false')
            .getMany();

         for (const campaign of unprocessedCampaigns) {
            try {
                const campaignDetails:CampaignLeadGenerationDto = {
                    campaign: campaign,
                    organizationId: campaign.baseColumn.userOrganization.organizationId,
                    isNewCampaign: false
                }

                this.eventEmitter.emit(Events.CREATED_CAMPAIGN_V2, campaignDetails);
                await this.campaignRepository.update( { id: campaign.id }, { lastProcessedAt: new Date() }).catch((error)=>{
                    throw new BadRequestException(error)
                })
            } catch (error) {
                this.logger.error(error)
            }
        }
    }

    async notifyUserForLeadCreation(payload: LeadNotificationDto){
        const { campaignId , type , message , lead , generatedMesssage} = payload
        const { firstName , lastName, photoURL } = lead
        const relations:FindOptionsRelations<Campaign> = {
          baseColumn:{
            userOrganization: true
          }
        }
        
        const { baseColumn , name } = await this.findCampaginById( campaignId , relations)
        const { userId } = baseColumn.userOrganization 
    
        const notificationDto:NotificationDto = {
          userId,
          data:{
            type,
            message,
            data: {
              campaignId,
              campaignName: name,
              generatedMesssage,
              leadName: lastName ? `${firstName} ${lastName}`.trim() : firstName,
              photoURL
            }
          }
        }
        
        this.eventEmitter.emit(Events.SEND_NOTIFICATION,notificationDto)
    }

    async getCampaignDropdown( userOrganizationIds:number[] ){
        const campaigns = await this.getCurrentCampaignsByUserOrganizationIds( userOrganizationIds )
        return campaigns.map(campaign => ({
            parentId: campaign.parentId,
            name: campaign.name
        }))
    }

    async getLatestCampaignByParentId(parentId:number){
        return this.campaignRepository.findOne({
            where:{ 
                parentId,
                isCurrent:true
            },
            relations:{
                tone:true,
                personality:true,
                language:true
            }
        })
    }

    async uploadLeadList( userOrganizationId:number, leadListDto: LeadUploadDto ){
        const { leads, campaignId } = leadListDto

        const campaign = await this.findManualLeadCampaign( userOrganizationId , campaignId )

        if(! campaign ){
            throw new BadRequestException("Campaign not found")
        }

        const payload: CreateLeadListDto = {
            campaign,
            leads,
            userOrganizationId
        }

        this.eventEmitter.emit(Events.UPLOAD_LEAD_LIST, payload)
    }

    async activateDeactivateCampaign(campaignId: number, isActive: boolean, userOrganizationIds: number[]) {
        const result = await this.campaignRepository.update(
            { id: campaignId, baseColumn: { userOrganizationId: In(userOrganizationIds) } },
            { isActive }
        ).catch((error) => {
            throw new BadRequestException(error)
        });

        if (result.affected === 0) {
            throw new BadRequestException('Campaign not found or user does not have permission to modify it');
        }

        return result;
    }

    @OnEvent(Events.UPDATE_LEAD_GENERATION_COUNT)
    async addLeadCountToCampaign(campaignId:number){
        await this.campaignRepositoryService.updateLeadGenerationCount(campaignId)
    }

    @OnEvent(Events.UPDATE_EMAIL_REPLY_COUNT)
    async updateEmailReplyCount(organizationLeadId:number){
        const organizationLead = await this.leadManagementService.getOrganizationLeadById(organizationLeadId)
        await this.campaignRepositoryService.updateEmailReplyCount(organizationLead.campaignId)
    }

    @OnEvent(Events.UPDATE_LINKEDIN_REPLY_COUNT)
    async updateLinkedinReplyCount(organizationLeadId:number){
        const organizationLead = await this.leadManagementService.getOrganizationLeadById(organizationLeadId)
        await this.campaignRepositoryService.updateLinkedinReplyCount(organizationLead.campaignId)
    }

    @OnEvent(Events.UPDATE_CONNECTION_ACCEPTED_COUNT)
    async updateConnectionAcceptedCount(organizationLeadId:number){
        const organizationLead = await this.leadManagementService.getOrganizationLeadById(organizationLeadId)
        await this.campaignRepositoryService.updateConnectionAcceptedCount(organizationLead.campaignId)
    }
}