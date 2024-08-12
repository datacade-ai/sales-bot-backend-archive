// campaign.service.ts
import { BadRequestException, Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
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
import { axiosPostRequest } from 'src/utils/axios';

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

    async createCampaign(user_organization_id: number, createCampaignDto: any): Promise<any> {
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
                version,
                user_organization_id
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

            const response = await axiosPostRequest(`https://example.invalid`, payload);

            await this.sendCampaignEmail({campaign_id: campaign.id, num_emails: 4})
            console.log('Save successfully:', response);

            await queryRunner.commitTransaction();

            return campaign;
        } catch (err) {
            console.log(err);
            await queryRunner.rollbackTransaction();
            throw new InternalServerErrorException(`Error creating campaign: ${err.message}`);
        } finally {
            await queryRunner.release();
        }
    }

    async getAllCampaigns(user_organization_id: number, page: number= 1, limit: number= 10): Promise<any> {
        try {
            const [result, total] = await this.campaignRepository.findAndCount({
                where: {
                    is_active: true,
                    is_deleted: false,
                    is_published: true,
                    user_organization_id: user_organization_id
                },
                select: ['name', 'id', 'version'],
                relations: ['campaign_details', 'campaign_settings'],
                take: limit,
                skip: (page - 1) * limit,
            });

            return {
                data: result,
                count: total,
                page,
                pageCount: Math.ceil(total / limit),
            };
        } catch (err) {
            throw new InternalServerErrorException(`Error fetching campaigns: ${err.message}`);
        }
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
            if (error.name === 'EntityNotFound') {
                throw new NotFoundException(`Campaign with id ${id} not found`);
            } else {
                throw new InternalServerErrorException(`Error fetching campaign by id: ${error.message}`);
            }
        }
    }

    async duplicateCampaign(userOrganizationId:number,id: number): Promise<any> {
        try {
            let oldCampaign = await this.getCampaignById(id);
            if (oldCampaign) {
                delete oldCampaign.id;
                delete oldCampaign.campaign_details.campaign_id;
                delete oldCampaign.campaign_details.id;
                delete oldCampaign.campaign_settings.campaign_id;
                delete oldCampaign.campaign_settings.id;
                oldCampaign['duplicate_campaign_id'] = id;
            }
            let newCampaign = await this.createCampaign(userOrganizationId,oldCampaign);

            return newCampaign;
        } catch (err) {
            throw new InternalServerErrorException(`Error duplicating campaign: ${err.message}`);
        }
    }

    async updateCampaign(userOrganizationId:number,id: number, campaignBody: any): Promise<any> {
        try {
            let oldCampaign = await this.getCampaignById(id);
            if (oldCampaign) {
                console.log(oldCampaign.version);
                campaignBody.version = oldCampaign.version + 1;
                campaignBody.original_campaign_id = id;
                let newCampaign = await this.createCampaign(userOrganizationId,campaignBody);
                await this.campaignRepository.update(id, { is_published: false });

                return newCampaign;
            }
        } catch (err) {
            throw new InternalServerErrorException(`Error updating campaign: ${err.message}`);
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
            const response = await axiosPostRequest(`https://example.invalid`, body);
            console.log('Email sent successfully:', response);
            return response;
        } catch (error) {
            console.error('Error sending email:', error.message);
            throw new InternalServerErrorException(`Error sending campaign email: ${error.message}`);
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
                    status: CampaignEmailStatus.PENDING,
		            email_id: email.email_id,
                    email_type: email.email_type
                });

                await queryRunner.manager.save(campaignEmail);

                const campaignEmailLead = await this.campaignEmailLeadRepository.create({
                    campaign_email_id: campaignEmail.id,
                    employee_research: research,
                    recipient_employee_name: recipient_employee_apollo.name || '',
                    recipient_employee_title: recipient_employee_apollo.title || '',
                    recipient_organization: recipient_organization_apollo.name || '',
                    recipient_employee_email: recipient_employee_apollo.email,
                    recipient_employee_location: recipient_employee_apollo.country,
                    recipient_employee_apollo,
                    recipient_organization_apollo
                });

                await queryRunner.manager.save(campaignEmailLead);
            }

            await queryRunner.commitTransaction();

            return { message: 'Data saved successfully' };
        } catch (error) {
            console.error('Error saving campaign email data:', error.message);
            await queryRunner.rollbackTransaction();
            throw new InternalServerErrorException(`Error saving campaign email data: ${error.message}`);
        } finally {
            await queryRunner.release();
        }
    }
    

    async deleteCampaignbyId(id) {
        try { 
            await this.updateCampaignById(id, { is_deleted: true });
            return { success: true }
        } catch (err) {
            throw new InternalServerErrorException(`Error deleting campaign: ${err.message}`);
        }    
    }

    async fetchPendingEmail(user_organization_id:number,campaignId?: number, page: number = 1, limit: number = 10): Promise<any> {
        try {
            const queryBuilder = this.campaignEmailRepository
                .createQueryBuilder('campaign_email')
                .leftJoinAndSelect('campaign_email.campaign_email_leads', 'campaign_email_lead')
                .leftJoin('campaign.id','campaign_email.campaign_id')
                .where('campaign_email.status = :status', { status: CampaignEmailStatus.PENDING})
                .andWhere('campaign.is_deleted = :is_deleted', { is_deleted: false})
                .andWhere('campaign.user_organization_id = :user_organization_id', { user_organization_id: user_organization_id});
            
            if (campaignId) {
                console.log(campaignId,"campaign_id");
                queryBuilder.andWhere('campaign_email.campaign_id = :campaignId', { campaignId });
            }
    
            const [result, total] = await queryBuilder
                .take(limit)
                .skip((page - 1) * limit)
                .getManyAndCount();
    
            return {
                data: result,
                count: total,
                page,
                pageCount: Math.ceil(total / limit),
            };
        } catch (error) {
            console.error('Error fetching pending campaign emails with leads:', error);
            throw new InternalServerErrorException(`Error fetching pending campaign emails with leads: ${error.message}`);
        }
    }
    
    async updateCampaignEmail(id: number, campaignBody: any): Promise<any> {
        try {
            await this.campaignEmailRepository.update(id, campaignBody);
            return { success: "Status Update Successfully"}
        } catch (err) {
            throw new InternalServerErrorException(`Error updating campaign: ${err.message}`);
        }
    }

    async fetchCampaignEmailLeads(campaignId?: number, page: number = 1, limit: number = 10): Promise<any> {
        try {
            const queryBuilder = this.campaignEmailLeadRepository
                .createQueryBuilder('campaign_email_lead');
    
            if (campaignId) {
                queryBuilder.where('campaign_email_lead.campaign_email_id = :campaignId', { campaignId });
            }
    
            const [result, total] = await queryBuilder
                .take(limit)
                .skip((page - 1) * limit)
                .getManyAndCount();
    
            return {
                data: result,
                count: total,
                page,
                pageCount: Math.ceil(total / limit),
            };
        } catch (error) {
            console.error('Error fetching campaign email leads:', error);
            throw new InternalServerErrorException(`Error fetching campaign email leads: ${error.message}`);
        }
    }
    
    
    async emailRewrite(body: any): Promise<any> {
        try {
            const campaignEmails = await this.campaignEmailRepository.find({where: {email_id: body.email_id} });
            for(let campaignEmail of campaignEmails){
                await this.campaignEmailRepository.update(campaignEmail.id, {subject: body.subject, body: body.body});
            }
            return campaignEmails
        } catch (error) {
            console.error('Error fetching campaign email leads:', error);
            throw new InternalServerErrorException(`Error fetching campaign email leads: ${error.message}`);
        }
    }
    
    async changeCampaignLeads(body: any): Promise<any> {
        try {
            const campaignEmails = await this.campaignEmailRepository.find({
                where: {
                    campaign_id: body.campaign_id,
                },
                relations: ['campaign_email_leads'],
            });
    
            if (campaignEmails.length === 0) {
                throw new NotFoundException(`No campaign emails found for campaign_id ${body.campaign_id}`);
            }
    
            const recipientOrganization = campaignEmails[0].campaign_email_leads.find(lead => lead.recipient_employee_email === body.receipient_email)?.recipient_organization;
    
            if (!recipientOrganization) {
                throw new NotFoundException(`No recipient organization found for recipient email ${body.receipient_email}`);
            }
    
            const campaignsLeads = await this.campaignEmailLeadRepository.find({
                where: {
                    recipient_organization: recipientOrganization,
                }
            });
    
            if (campaignsLeads.length === 0) {
                throw new NotFoundException(`No campaign leads found for recipient organization ${recipientOrganization}`);
            }
    
            let receipients = [];
            for (let lead of campaignsLeads) {
                receipients.push(lead.recipient_employee_email);
            }
            const uniqueReceipients = [...new Set(receipients)];
    
            let payload = {
                "campaign_id": body.campaign_id,
                "recipient_organization_primary_domain": recipientOrganization,
                "recipient_names": uniqueReceipients
            };
    
            const response = await axiosPostRequest(`${process.env.BASE_URL_APOLO}/change_lead`, payload);
    
            return response;
        } catch (error) {
            if (error instanceof NotFoundException) {
                console.error('NotFoundException:', error.message);
                throw error;
            } else {
                console.error('Error changing campaign leads:', error.message);
                throw new InternalServerErrorException(`Error changing campaign leads: ${error.message}`);
            }
        }
    }
    
}
