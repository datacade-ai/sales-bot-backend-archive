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
    await queryRunner.startTransaction("READ COMMITTED");
    let campaign:Campaign;
    try {
      dto.campaign.userOrganization = user.userOrganizationId[0];
      dto.campaign.createdBy = user.id;
      dto.campaignDetails.createdBy = user.id;
      dto.campaignSettings.createdBy = user.id;
      
      dto.campaignSettings._allowSendingFrom = "13:00:00"
      dto.campaignSettings._allowSendingTo = "17:00:00"

      campaign = await queryRunner.create<Campaign>(Campaign,dto.campaign)

      dto.campaignDetails.campaign = campaign
      dto.searchParameters.campaign = campaign
      dto.campaignSettings.campaign = campaign

      // TODO: Remove this
      dto.campaignDetails.pricePerYearUSD = 1000
      dto.campaignDetails.personas
      dto.campaignDetails.personas = dto.campaignDetails.personas.map((p) => {
        p.jobTitles = p.function
        return p
      })
      dto.searchParameters.numEmployeesRange = {
        minimum: dto.searchParameters.numEmployeesRange.minimum,
        maximum: dto.searchParameters.numEmployeesRange.minimum + 100
      }

      const persona = dto.campaignDetails.personas
      delete dto.campaignDetails.personas  
      // TODO: Remove this

      // TODO: Remove this
      dto.campaignDetails.pricePerYearUSD = 1000
      dto.campaignDetails.personas = dto.campaignDetails.personas.map((p) => {
        p.jobTitles = p.function
        return p
      })
      dto.searchParameters.numEmployeesRange = {
        minimum: dto.searchParameters.numEmployeesRange.minimum,
        maximum: dto.searchParameters.numEmployeesRange.minimum + 100
      }
      // TODO: Remove this
      
      const campaignDetails = await queryRunner.create<CampaignDetails>(CampaignDetails,dto.campaignDetails)
      
      persona.forEach(async (p:Persona) => {
        p.campaignDetailsId = campaignDetails.id
        await queryRunner.create<Persona>(Persona,p)
      })

      await queryRunner.create<SearchParameters>(SearchParameters,dto.searchParameters);

      await queryRunner.create<CampaignSettings>(CampaignSettings,dto.campaignSettings);
      
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(`Error while creating campaign ${error.message}`);
    } finally {
      await queryRunner.release();
    }
    
    const createdCampaign = await this.campaignRepository.createQueryBuilder("campaign")
        .leftJoin("campaign.campaignDetails", "details")
        .leftJoin("campaign.campaignSettings", "campaignSettings")
        .leftJoin("campaign.searchParameters", "searchParameters")
        .leftJoin("details.personas", "personas")
        .select([
          "campaign.id",
          "campaign.name",
          "campaign.status",
          "campaign.isActive",
          "campaign.isPublished",
        
          // "details.companyName",
          "details.productServiceDescription",
          "details.painPoints",
          "details.keyFeatures",
          "details.proofPoints",
          "details.purpose",
          "details.productServiceName",
          "details.productService",
          "details.pricePerYearUSD",
          "details.approach",
          "details.targetCompanyProductService",
          
          "campaignSettings._allowSendingFrom",
          "campaignSettings._allowSendingTo",
          "campaignSettings.followups",
          "campaignSettings.dayOfWeek",
          
          "searchParameters.keywords", 
          "searchParameters.locations",
          "searchParameters.leadPerCompany",
          "searchParameters.numEmployeesRange", 

          "personas.name",
          "personas.jobTitles",
          "personas.seniority",
          "personas.function",
          "personas.painPointsMapping",
          "personas.keyFeaturesMapping",
          "personas.proofPointsMapping"
        ])
        .addSelect("details.targetPreviousLeads","targetPrevLeads")
        .where("campaign.id = :id", { id: campaign.id })
        .getOne();
        
      const payloadForAi = {
        ...createdCampaign,
        orgId: user.userOrganizationId[0].organization.id,
        companyName: user.userOrganizationId[0].organization.name
      }

      this.eventEmitter.emit(Events.CREATED_CAMPAIGN,payloadForAi);

      return createdCampaign;
  }

  async getCampaignsForOrganization(organizationId:number){
    const campaigns = await this.campaignRepository.find({
      where: {userOrganization:{organization:{id:organizationId}}},
      relations: ['campaignDetails','campaignSettings','searchParameters']
    });
    return campaigns;
  }

}