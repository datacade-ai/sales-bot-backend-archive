import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
//import { Repository } from 'typeorm';
import { Repository, Connection } from 'typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { CreateCampaignDto } from './dto/create-campaigns.dto';
import { commaSeparatedStringToArray } from 'src/utils/convertArrayToCommaSeparated';

@Injectable()
export class CampaignService {
    constructor(
        @InjectRepository(Campaign)
        private campaignRepository: Repository<Campaign>,
        @InjectRepository(CampaignDetails)
        private campaignDetailsRepository: Repository<CampaignDetails>,
        @InjectRepository(CampaignSettings)
        private campaignSettingsRepository: Repository<CampaignSettings>,
        private connection: Connection,
    ) {}

async createCampaign(createCampaignDto: any): Promise<any> {
    const queryRunner = this.connection.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
        const { name, is_deleted, is_active, campaign_details, campaign_settings, duplicate_campaign_id, version, original_campaign_id } = createCampaignDto;

        const campaign = this.campaignRepository.create({
            name,
            is_deleted,
            is_active,
            duplicate_campaign_id,
            original_campaign_id,
            version
        });

        await queryRunner.manager.save(campaign);

        const campaignDetails = this.campaignDetailsRepository.create({
            ...campaign_details,
            campaign_id: campaign.id,
        });

        await queryRunner.manager.save(campaignDetails);

        const campaignSettings = this.campaignSettingsRepository.create({
            ...campaign_settings,
            campaign_id: campaign.id,
        });

        await queryRunner.manager.save(campaignSettings);

        await queryRunner.commitTransaction();

        return campaign;
    } catch (err) {
        console.log(err)
        await queryRunner.rollbackTransaction();
        throw err;
    } finally {
        await queryRunner.release();
    }
}

async getAllCampaigns(): Promise<Campaign[]> {
    const campaigns = await this.campaignRepository.find({
        relations: ['campaign_details', 'campaign_settings'],
    });
    return campaigns;
}

/*
async getCampaignById(id: any) {
    
}
*/
async getCampaignById(id: number): Promise<Campaign> {
    try {
        const campaign: any = await this.campaignRepository.findOneOrFail({
            where: { id },
            relations: ['campaign_details', 'campaign_settings'],
        });
        if(campaign){
            campaign.campaign_details.job_titles = commaSeparatedStringToArray(campaign.campaign_details.job_titles)
            campaign.campaign_details.pain_points = commaSeparatedStringToArray(campaign.campaign_details.pain_points)
            campaign.campaign_details.key_features = commaSeparatedStringToArray(campaign.campaign_details.key_features)
            campaign.campaign_details.proof_points = commaSeparatedStringToArray(campaign.campaign_details.proof_points)
        }
        return campaign;
    } catch (error) {
        throw new NotFoundException(`Campaign with id ${id} not found`);
    }
}


async duplicateCampaign(id){
    let oldcampaign =await this.getCampaignById(id);
    if(oldcampaign){
        delete oldcampaign.id;
        delete oldcampaign.campaign_details.campaign_id;
        delete oldcampaign.campaign_details.id;
        delete oldcampaign.campaign_settings.campaign_id;
        delete oldcampaign.campaign_settings.id;
        oldcampaign['duplicate_campaign_id'] = id
    }
    let newCampaign=await this.createCampaign(oldcampaign);

    return newCampaign
}


async updateCampaign(id, campaignBody){
    let oldcampaign =await this.getCampaignById(id);
    if(oldcampaign){
        console.log(oldcampaign.version)
        campaignBody.version = oldcampaign.version + 1;
        campaignBody.original_campaign_id = id
        let newCampaign=await this.createCampaign(campaignBody);
        await this.campaignRepository.update(id, { is_published: false });

        return newCampaign
    }

}

}
