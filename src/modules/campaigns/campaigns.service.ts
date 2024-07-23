import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Connection } from 'typeorm';
import { Campaign } from './entities/campaigns.entity';
import { CampaignDetails } from './entities/campaignsDetails.entity';
import { CampaignSettings } from './entities/campaignSetting.entity';
import { CampaignEmail } from './entities/campaignEmail.entity';
import { CampaignEmailLead } from './entities/campaignEmailLead.entity';
import { CreateCampaignDto } from './dto/create-campaigns.dto';
import { commaSeparatedStringToArray } from 'src/utils/utils';
import { CampaignEmailStatus } from './dto/campaignEmailStatus.enum';
import axios from 'axios';

@Injectable()
export class CampaignService {
    constructor(
        @InjectRepository(Campaign)
        private campaignRepository: Repository<Campaign>,
        @InjectRepository(CampaignDetails)
        private campaignDetailsRepository: Repository<CampaignDetails>,
        @InjectRepository(CampaignSettings)
        private campaignSettingsRepository: Repository<CampaignSettings>,
        @InjectRepository(CampaignEmail)
        private campaignEmailRepository: Repository<CampaignEmail>,
        @InjectRepository(CampaignEmailLead)
        private campaignEmailLeadRepository: Repository<CampaignEmailLead>,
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

            let campaign_detail_external = campaign_details;

            let search_param = campaign_detail_external.search_parameters;

            delete campaign_detail_external.search_parameters;

            let payload = {
                campaign_details: { ...campaign_detail_external, company_name: "abc", campaign_id: campaign.id.toString(), original_campaign_id }
                , search_parameters: search_param
            }

            // TO BE CHECKED
            const response = await axios.post(`${process.env.BASE_URL_APOLO}/campaigns`, payload, {
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            console.log('Save successfully:', response.data);

            await queryRunner.commitTransaction();

            return campaign;
        } catch (err) {
            console.log(err);
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async getAllCampaigns(): Promise<Campaign[]> {
        const campaigns = await this.campaignRepository.find({
            where: {
                is_active: true,
                is_deleted: false,
                is_published: true
            },
            select: ['name', 'id', 'version'],
            relations: ['campaign_details', 'campaign_settings'],
        });
        return campaigns;
    }

    async getCampaignById(id: number): Promise<Campaign> {
        try {
            const campaign: any = await this.campaignRepository.findOneOrFail({
                where: { id },
                relations: ['campaign_details', 'campaign_settings'],
            });
            if (campaign) {
                campaign.campaign_details.job_titles = commaSeparatedStringToArray(campaign.campaign_details.job_titles);
                campaign.campaign_details.pain_points = commaSeparatedStringToArray(campaign.campaign_details.pain_points);
                campaign.campaign_details.key_features = commaSeparatedStringToArray(campaign.campaign_details.key_features);
                campaign.campaign_details.proof_points = commaSeparatedStringToArray(campaign.campaign_details.proof_points);
            }
            return campaign;
        } catch (error) {
            throw new NotFoundException(`Campaign with id ${id} not found`);
        }
    }

    async duplicateCampaign(id: number): Promise<any> {
        let oldCampaign = await this.getCampaignById(id);
        if (oldCampaign) {
            delete oldCampaign.id;
            delete oldCampaign.campaign_details.campaign_id;
            delete oldCampaign.campaign_details.id;
            delete oldCampaign.campaign_settings.campaign_id;
            delete oldCampaign.campaign_settings.id;
            oldCampaign['duplicate_campaign_id'] = id;
        }
        let newCampaign = await this.createCampaign(oldCampaign);

        return newCampaign;
    }

    async updateCampaign(id: number, campaignBody: any): Promise<any> {
        let oldCampaign = await this.getCampaignById(id);
        if (oldCampaign) {
            console.log(oldCampaign.version);
            campaignBody.version = oldCampaign.version + 1;
            campaignBody.original_campaign_id = id;
            let newCampaign = await this.createCampaign(campaignBody);
            await this.campaignRepository.update(id, { is_published: false });

            return newCampaign;
        }
    }

    async updateCampaignById(id: number, body: any): Promise<any> {
        try {
            const oldCampaign = await this.getCampaignById(id);
            
            if (!oldCampaign) {
                throw new NotFoundException(`Campaign with id ${id} not found`);
            }
    
            await this.campaignRepository.update(id, body);
            return { message: 'Campaign updated successfully' };
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            } else {
                throw new BadRequestException(`Error updating campaign: ${error.message}`);
            }
        }
    }

    async sendCampaignEmail(body: any): Promise<any> {
        try {
            const response = await axios.post(`${process.env.BASE_URL_APOLO}/emails`, body, {
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            console.log('Email sent successfully:', response.data);
            return response.data;
        } catch (error) {
            console.error('Error sending email:', error.response ? error.response.data : error.message);
            throw error;
        }
    }

    async saveCampaignEmailData(body: any): Promise<any> {
        const queryRunner = this.connection.createQueryRunner();

        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const { campaign_id, emails, research, recipient_employee_name, recipient_employee_title, recipient_organization, recipient_employee_email, recipient_employee_location, recipient_employee_apollo, recipient_organization_apollo } = body;

            for (const email of emails) {
                const campaignEmail = await this.campaignEmailRepository.create({
                    campaign_id,
                    subject: email.subject_line,
                    body: email.email_body,
                    status: CampaignEmailStatus.APPROVED,
		            email_id: email.email_id,
                    email_type: email.email_type
                });

                await queryRunner.manager.save(campaignEmail);

                const campaignEmailLead = await this.campaignEmailLeadRepository.create({
                    campaign_email_id: campaignEmail.id,
                    employee_research: research,
                    recipient_employee_name,
                    recipient_employee_title,
                    recipient_organization,
                    recipient_employee_email,
                    recipient_employee_location,
                    recipient_employee_apollo,
                    recipient_organization_apollo
                });

                await queryRunner.manager.save(campaignEmailLead);
            }

            await queryRunner.commitTransaction();

            return { message: 'Data saved successfully' };
        } catch (error) {
            console.error('Error saving campaign email data:', error.response ? error.response.data : error.message);
            await queryRunner.rollbackTransaction();
            throw error;
        } finally {
            await queryRunner.release();
        }
    }
    

    async deleteCampaignbyId(id) {
       await this.updateCampaignById(id, { is_deleted: true });
       return { success: true }
    }
    
    
    async fetchPendingEmail() {
        try {
            console.log("yahan kuch aaya ")
            const pendingCampaignEmails = await this.campaignEmailRepository
                .createQueryBuilder('campaign_email')
                .leftJoinAndSelect('campaign_email.campaign_email_leads', 'campaign_email_lead')
                .where('campaign_email.status = :status', { status: 'pending' })
                .getMany();
    
            return pendingCampaignEmails;
        } catch (error) {
            console.error('Error fetching pending campaign emails with leads:', error);
            throw error;
        }
    }
}
