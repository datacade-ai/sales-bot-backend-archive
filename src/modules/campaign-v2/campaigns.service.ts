import { BadRequestException, Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Campaign } from "./entities/campaigns.entity";
import { CampaignDetails } from "./entities/campaignsDetails.entity";
import { CampaignSettings } from "./entities/campaignSetting.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { SearchParameters } from "./entities/campaignsSearchParams.entity";
import { MainCampaignDto } from "./dto/main.dto";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { Persona } from "./entities/personas.entity";

@Injectable()
export class CampaignsService {
  constructor(
    @InjectRepository(Campaign) 
    private campaignRepository: Repository<Campaign>,

    @Inject(EventEmitter2)
    private eventEmitter: EventEmitter2
  ) {}

  async initiateTransaction(user:PayloadDto,dto:MainCampaignDto){
    const queryRunner = new CustomQueryRunner();
    await queryRunner.startTransaction();

    try {
      dto.campaign.userOrganization = user.userOrganizationId[0];
      dto.campaign.createdBy = user.id;
      dto.campaignDetails.createdBy = user.id;
      dto.campaignSettings.createdBy = user.id;
      
      dto.campaignSettings._allowSendingFrom = "13:00:00"
      dto.campaignSettings._allowSendingTo = "17:00:00"

      const campaign = await queryRunner.create<Campaign>(Campaign,dto.campaign)
      
      dto.campaignDetails.campaign = campaign
      dto.searchParameters.campaign = campaign
      dto.campaignSettings.campaign = campaign
      const persona = dto.campaignDetails.personas
      delete dto.campaignDetails.personas

      const campaignDetails = await queryRunner.create<CampaignDetails>(CampaignDetails,dto.campaignDetails)
      
      persona.forEach(async (p:Persona) => {
        p.campaignDetailsId = campaignDetails.id
        await queryRunner.create<Persona>(Persona,p)
      })

      await queryRunner.create<SearchParameters>(SearchParameters,dto.searchParameters);

      await queryRunner.create<CampaignSettings>(CampaignSettings,dto.campaignSettings);

      await queryRunner.commitTransaction();

      const createdCampaign = await this.campaignRepository.findOne({
        where: {id:campaign.id},
        relations: ['campaignDetails','campaignSettings','searchParameters','campaignDetails.personas']
      });
      
      const payloadForAi = {
        ...createdCampaign,
        orgId: user.userOrganizationId[0].organization.id,
        companyName: user.userOrganizationId[0].organization.name
      }

      this.eventEmitter.emit(Events.CREATED_CAMPAIGN,payloadForAi);

      return createdCampaign;
    
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(`Error while creating campaign ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  async getCampaignsForOrganization(organizationId:number){
    const campaigns = await this.campaignRepository.find({
      where: {userOrganization:{organization:{id:organizationId}}},
      relations: ['campaignDetails','campaignSettings','searchParameters']
    });
    return campaigns;
  }

}