import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Campaign } from './entities/compaigns.entity';
import { CampaignDetails } from './entities/compaignsDetails.entity';
import { CampaignSettings } from './entities/compaignSetting.entity';
import { CreateCampaignDto } from './dto/create-compaigns.dto';

@Injectable()
export class CampaignService {
    constructor(
        @InjectRepository(Campaign)
        private campaignRepository: Repository<Campaign>,
        @InjectRepository(CampaignDetails)
        private campaignDetailsRepository: Repository<CampaignDetails>,
        @InjectRepository(CampaignSettings)
        private campaignSettingsRepository: Repository<CampaignSettings>,
    ) {}

    async createCampaign(createCampaignDto: CreateCampaignDto): Promise<any> {
        // Destructure DTO
        const { name, is_deleted, is_active, campaign_details, campaign_settings } = createCampaignDto;

        console.log(name,is_active,is_deleted,"name");

        // Create Campaign Entity
        const campaign = this.campaignRepository.create({
            name,
            is_deleted,
            is_active,
        });

        console.log("campaign");

        // Save Campaign Entity
        await this.campaignRepository.save(campaign);

        // Create CampaignDetails Entity
        const campaignDetails = this.campaignDetailsRepository.create({
            ...campaign_details,
            campaign_id: campaign.id, // Assign the created campaign id
        });

        // Save CampaignDetails Entity
        await this.campaignDetailsRepository.save(campaignDetails);

        // Create CampaignSettings Entity
        const campaignSettings = this.campaignSettingsRepository.create({
            ...campaign_settings,
            campaign_id: campaign.id, // Assign the created campaign id
        });

        // Save CampaignSettings Entity
        await this.campaignSettingsRepository.save(campaignSettings);

        // Return the created Campaign entity
        return campaign;
    }


    async getAllCampaigns(): Promise<Campaign[]> {
        const campaigns = await this.campaignRepository.find({
            relations: ['campaign_details', 'campaign_settings'],
        });
        return campaigns;
    }
}
