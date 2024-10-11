import { Injectable, Logger} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DeepPartial, Repository } from "typeorm";
import { Campaign } from "./entities/campaigns.entity";
import { MainCampaignDto } from "./dto/main.dto";
import { Persona } from "./entities/personas.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { EmailInstructions } from "./entities/campaign.enum";
import { Cron, CronExpression } from "@nestjs/schedule";
import { EmailPollDto } from "../ai-communication/dto/email-poll.dto";

@Injectable()
export class CampaignsV2Service {

    logger = new Logger(CampaignsV2Service.name)

    constructor(
        @InjectRepository(Campaign)
        private readonly campaignRepository: Repository<Campaign>,

        @InjectRepository(Persona)
        private readonly personaRepository: Repository<Persona>,

        private readonly eventEmitter:EventEmitter2
    ) {}

    async createCampaign(dto:MainCampaignDto){

        const queryRunner = new CustomQueryRunner()

        const personaDto = dto.campaignDetails.personas
        delete dto.campaignDetails.personas
        
        // TODO: Remove hardcoded values and replace with the actual values
        dto.campaignDetails.pricePerYearUSD = 1000

        const campaign = {
            ...dto.campaign,
            ...dto.campaignDetails,
            ...dto.campaignSettings,
            ...dto.searchParameters
        };
        try {
            await queryRunner.startTransaction()
            const newCampaign = await queryRunner.create<Campaign>(Campaign,campaign);

            const persona = personaDto.map(persona => ({
                ...persona,
                campaignId: newCampaign.id
            }));
            
            await queryRunner.create<Persona>(Persona,persona as DeepPartial<Persona>);
            await queryRunner.commitTransaction()
            const createdCampaign = await this.campaignRepository.findOne({
                where:{id:newCampaign.id},
                relations:{
                    userOrganization: {
                      organization: true
                    },
                    personas: true
                }
            })

            const payloadForAi = {
            ...createdCampaign,
            orgId:createdCampaign.userOrganization.organization.id,
            companyName:createdCampaign.userOrganization.organization.name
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

    async saveCampaignApproach(campaignId: number, approachId: number, instructions: EmailInstructions[]) {
        const campaign = await this.campaignRepository.findOne({where: {id: campaignId}})
        campaign.approchId = approachId
        campaign.approachInstructions = instructions
        return this.campaignRepository.save(campaign)
    }

    async getCampaignsForOrganization(userOrganizationId:number){
        const campaigns = await this.campaignRepository.find({
            where: {
              userOrganization:{id:userOrganizationId},
              isDeleted: false
            }
          });
          return campaigns;
    }

    async getCampaignById(campaignId: number) {
        return this.campaignRepository.findOne({
            where: { id: campaignId }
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
            .leftJoinAndSelect('campaign.userOrganization', 'userOrganization')
            .where('DATE(campaign.lastProcessedAt) < DATE(:threshold)', { threshold: new Date().toISOString().split('T')[0] })
            .andWhere('campaign.isActive = :isActive', { isActive: true })
            .getOne();

        if (unprocessedCampaigns) {
            const pollDto:EmailPollDto = {
                campaignId: unprocessedCampaigns.id,
                organizationId: unprocessedCampaigns.userOrganization.organizationId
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
            .leftJoinAndSelect('campaign.userOrganization', 'userOrganization')
            .where('DATE(campaign.lastProcessedAt) < DATE(:threshold)', { threshold: new Date().toISOString().split('T')[0] })
            .getOne();
            
        if (unprocessedCampaigns) {
            this.eventEmitter.emit(Events.PROCESS_CAMPAIGNS, {campaignId: unprocessedCampaigns.id,organizationId: unprocessedCampaigns.userOrganization.organizationId});
        }
    }
}
