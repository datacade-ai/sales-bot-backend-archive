import { BadRequestException, Injectable, Logger} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DeepPartial, FindOptionsRelations, In, Repository } from "typeorm";
import { Campaign } from "./entities/campaigns.entity";
import { MainCampaignDto } from "./dto/main.dto";
import { Persona } from "./entities/personas.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { Cron, CronExpression } from "@nestjs/schedule";
import { EmailPollDto } from "../ai-communication/dto/email-poll.dto";
import { CommonUtils } from "src/utils/common-utils";
import { NotificationDto } from "../events/dto/notification.dto";
import { LeadNotificationDto } from "./dto/user-notification.dto";
import { CampaignEditDto } from "./dto/campaign-edit.dto";
import { LeadStatus } from "../lead-management/enum/lead-status.enum";
import { ClassificationType } from "../ai-communication/enum/classfication-type.enum";

@Injectable()
export class CampaignsV2Service {

    logger = new Logger(CampaignsV2Service.name)

    constructor(
        @InjectRepository(Campaign)
        private readonly campaignRepository: Repository<Campaign>,
        private readonly eventEmitter:EventEmitter2
    ) {}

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

    private async campaignTransaction( userOrganizationId:number, dto:MainCampaignDto , queryRunner:CustomQueryRunner, parentId?:number){
        const personaDto = dto.campaignDetails.personas
        delete dto.campaignDetails.personas
        
        // TODO: Remove hardcoded values and replace with the actual values
        dto.campaignDetails.pricePerYearUSD = 1000

        const campaign = {
            ...dto.campaign,
            ...dto.campaignDetails,
            ...dto.campaignSettings,
            ...dto.searchParameters,
            approachInstructions: dto.campaignDetails.instructions,
            isCurrent:true,
            ...( parentId && { parentId } )
        } as unknown as Partial<Campaign>;

        const campaignWithUserOrganizationId = CommonUtils.addUserOrganizationId(campaign,userOrganizationId)
        const newCampaign = await queryRunner.create<Campaign>(Campaign,campaignWithUserOrganizationId);

        const persona = personaDto.map(persona => ({
            ...persona,
            campaignId: newCampaign.id
        }));

        await queryRunner.create<Persona>(Persona,persona as DeepPartial<Persona>);

        return newCampaign;
    }
    
    async createCampaign( userOrganizationId:number, dto:MainCampaignDto){
        const queryRunner = new CustomQueryRunner()
        try {
            await queryRunner.startTransaction()
            const newCampaign = await this.campaignTransaction(userOrganizationId,dto,queryRunner)
            await queryRunner.update<Campaign>(Campaign, { id: newCampaign.id }, { parentId: newCampaign.id });
            await queryRunner.commitTransaction()
            const createdCampaign = await this.campaignRepository.findOne({
                where:{id:newCampaign.id},
                relations:{
                    baseColumn:{
                      userOrganization: {
                        organization: true
                    }},
                    personas: true,
                    tone: true,
                    personality: true
                }
            })

            const payloadForAi = {
            ...createdCampaign,
            orgId:createdCampaign.baseColumn.userOrganization.organization.id,
            companyName:createdCampaign.baseColumn.userOrganization.organization.name
            }

            this.eventEmitter.emit(Events.CREATED_CAMPAIGN,payloadForAi);

            return {
                message: "Campaign created successfully",
                campaignId: newCampaign.id
            }
        } catch (error) {
            queryRunner.rollbackTransaction()
            this.logger.error(error)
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
            }
        })

        if(! parentCampaign){
            throw new BadRequestException("Parent campaign not found")
        }

        const queryRunner = new CustomQueryRunner()
        try {
            await queryRunner.startTransaction()
            await queryRunner.update<Campaign>(Campaign, { parentId: campaignEditDto.parentId }, { isCurrent: false, isActive: false });
            await this.campaignTransaction( parentCampaign.baseColumn.userOrganizationId,campaignEditDto.campaign,queryRunner,campaignEditDto.parentId )
            await queryRunner.commitTransaction()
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
        return this.campaignRepository.findOne({
            where: { id: campaignId },
            relations:{
                tone: true,
                personality: true,
                personas: true
            }
        });
    }

    async finishedProcessing(campaignId: number) {
        const campaign = await this.campaignRepository.findOne({
            where: { id: campaignId }
        });
        campaign.lastProcessedAt = new Date();
        this.campaignRepository.save(campaign);

        const unprocessedCampaigns = await this.campaignRepository
            .createQueryBuilder('campaign')
            .leftJoinAndSelect('campaign.baseColumn.userOrganization', 'userOrganization')
            .where('DATE(campaign.lastProcessedAt) < DATE(:threshold)', { threshold: new Date().toISOString().split('T')[0] })
            .andWhere('campaign.isActive = :isActive', { isActive: true })
            .getOne();

        if (unprocessedCampaigns) {
            const pollDto:EmailPollDto = {
                campaignId: unprocessedCampaigns.id,
                organizationId: unprocessedCampaigns.baseColumn.userOrganization.organizationId,
                numEmails: unprocessedCampaigns.leadsPerDay
            }
            console.log("pollDto",pollDto)
            this.eventEmitter.emit(Events.PROCESS_CAMPAIGNS, pollDto);
        }
        return null;
    }

    @Cron(CronExpression.EVERY_12_HOURS)
    async startProcess(){
        const unprocessedCampaigns = await this.campaignRepository
            .createQueryBuilder('campaign')
            .leftJoinAndSelect('campaign.baseColumn.userOrganization', 'userOrganization')
            .where('DATE(campaign.lastProcessedAt) < DATE(:threshold)', { threshold: new Date().toISOString().split('T')[0] })
            .getOne();
            
        if (unprocessedCampaigns) {
            this.eventEmitter.emit(Events.PROCESS_CAMPAIGNS, {campaignId: unprocessedCampaigns.id,organizationId: unprocessedCampaigns.baseColumn.userOrganization.organizationId});
        }
    }

    async notifyUserForLeadCreation(payload: LeadNotificationDto){
        const { campaignId , type , message , lead , generatedMesssage} = payload
        const { firstName , lastName, photoURL } = lead
        const relations:FindOptionsRelations<Campaign> = {
          baseColumn:{
            userOrganization:true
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

    async getCampaignStatistics(userOrganizationIds: number[], parentCampaignId: number) {
        const campaignDetails = await this.campaignRepository.findOne({
            where: {
                baseColumn: {
                    userOrganizationId: In(userOrganizationIds)
                },
                parentId: parentCampaignId,
                isCurrent: true
            },
            relations: {
                parent: {
                    children: {
                        organizationLeads: true,
                        generatedMessages: {
                            thread: {
                                communications: true
                            }
                        }
                    }
                }
            },
            select:{
                parent:{
                    id:true,
                    children:{
                        id:true,
                        organizationLeads:true,
                        generatedMessages:{
                            id:true,
                            thread:{
                                id:true,
                                communications:true
                            }
                        }
                    }
                }
            }
        });

        const statistics = {
            totalEmailsSent: 0,
            uniqueLeadsContacted: 0,
            uniqueReplies: 0,
            uniquePositiveReplies: 0,
            uniqueBounced: 0,
            totalOutOfOffice: 0
        };

    
        campaignDetails.parent.children.forEach(child => {
  
            for (const lead of child.organizationLeads) {
                // Count unique leads contacted
                if (lead.lastContactedAt !== null) {
                    console.log("lead->",lead)
                    statistics.uniqueLeadsContacted++;
                }
                // Count unique replies
                if (lead.leadStatus === LeadStatus.REPLIED) {
                    statistics.uniqueReplies++;
                }
            }

            for (const message of child.generatedMessages) {
                const communications = message?.thread?.communications;

                if (! communications?.length ) {
                    continue;
                }

                for (const comm of communications) {
                    const uniquePositiveRepliedCounted = false;
                    const uniqueBouncedCounted = false;

                    if (comm.classificationType === ClassificationType.POSITIVE && !uniquePositiveRepliedCounted) {
                        statistics.uniquePositiveReplies++;
                    }

                    if (comm.classificationType === ClassificationType.BOUNCED && !uniqueBouncedCounted) {
                        statistics.uniqueBounced++;
                    }

                    if (!comm.isIncoming) {
                        console.log("comm->",message.id)
                        statistics.totalEmailsSent++;
                    }

                    if (comm.classificationType === ClassificationType.OUT_OF_OFFICE) {
                        statistics.totalOutOfOffice++;
                    }
                }
            }
        });

        return statistics;
    }
}
