import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { MainResponseDto } from '../dto/response/mainResponse.dto';
import { CustomQueryRunner } from 'src/db-transaction-manager/queryRunner.service';

import { Lead } from 'src/modules/lead-management/entities/leads.entity';
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { GenerateMessage } from 'src/modules/generated-email-management/entities/generateMessage.entity';
import { RecipientCompanyDto } from 'src/modules/recipient-company/dto/create-recepient-company.dto';
import { LeadDto } from 'src/modules/lead-management/dto/create-lead.dto';
import { GenerateMessageDto } from 'src/modules/generated-email-management/dto/create-generated-message.dto';
import { CampaignsService } from '../campaigns.service';
import { Campaign } from '../entities/campaigns.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { EventLeadHistoryDto } from 'src/modules/lead-management/dto/event-lead-employment-history.dto';
import { LeadListenerService } from 'src/modules/lead-management/leadListner.service';
import { FollowupService } from 'src/modules/generated-email-management/followup.service';
import { RequestCreateFollowupDto } from 'src/modules/generated-email-management/dto/create-followup.dto';
import { htmlToText } from 'html-to-text';
import { OrganizationLead } from 'src/modules/lead-management/entities/organizationLeads.entity';

@Injectable()
export class LeadTransaction {

    logger = new Logger('LeadTransaction');

    constructor(
        @Inject(CampaignsService)
        private readonly campaignsService: CampaignsService,
    
        @Inject(LeadListenerService)
        private readonly leadListenerService: LeadListenerService,

        @Inject(FollowupService)
        private readonly followupService: FollowupService,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,
    ) {}
    
    async StartTransaction(response:MainResponseDto) {
        const queryRunner = new CustomQueryRunner();
        await queryRunner.startTransaction("READ UNCOMMITTED");
        
        try{
            const organizationLead = await this.createLead(response,queryRunner);
            
            const organizationLeadWithRelations = await queryRunner.read(OrganizationLead,{
                where:{
                    id:organizationLead.id
                },
                relations:['lead','organization','recipientCompany','campaign','persona']
            });

            const generateEmailPayload = {
                context: {
                    instructions: organizationLeadWithRelations.campaign.approachInstructions
                },
                organization_name: organizationLeadWithRelations.organization.name,
                recipient_employee_name: organizationLeadWithRelations.lead.firstName + " " + organizationLeadWithRelations.lead.lastName,
                recipient_employee_title: organizationLeadWithRelations.lead.title,
                recipient_company_name: organizationLeadWithRelations.recipientCompany?.companyName,
                product_service_description: organizationLeadWithRelations.campaign.productServiceDescription,
                product_service: organizationLeadWithRelations.campaign.productService,
                pain_point: this.selectRandomFromArray(organizationLeadWithRelations.persona.painPoints),
                key_feature: this.selectRandomFromArray(organizationLeadWithRelations.persona.keyFeatures),
                proof_point: this.selectRandomFromArray(organizationLeadWithRelations.campaign.proofPoints),
                research: JSON.stringify(organizationLeadWithRelations.talkingPoints),
                approach: {
                    // tone: organizationLeadWithRelations.campaign.approach.tone,
                    // language: organizationLeadWithRelations.campaign.approach.language,
                    // formality: organizationLeadWithRelations.campaign.approach.formality,
                    // word_choice: organizationLeadWithRelations.campaign.approach.wordChoice,
                    tone: 'formal',
                    language: 'english',
                    formality: 'professional',
                    word_choice: 'sophisticated'
                },
            };
            
            await queryRunner.commitTransaction();
            await queryRunner.release();

            this.eventEmitter.emit(Events.LEAD_CREATED,  generateEmailPayload );

            return {message:"Data saved successfully"}
        } catch (error) {
            await queryRunner.rollbackTransaction();
            this.logger.error(error.message)
            this.logger.error(error.stack)
            throw new BadRequestException(`Failed due to ${error.message}`);
        } finally {
            await queryRunner.release();
        }
    }

    selectRandomFromArray(array: string[]) {
        return array[Math.floor(Math.random() * array.length)];
    }

    async createRecipientCompany(response:MainResponseDto, queryRunner:CustomQueryRunner) {
        const recipientCompanyDto:RecipientCompanyDto = {
            companyName: response.recipient_employee_apollo.organization.name,
            referenceId: response.recipient_employee_apollo.organization.id,
            website: response.recipient_employee_apollo.organization.website_url,
            linkedinURL: response.recipient_employee_apollo.organization.linkedin_url,
            facebookURL: response.recipient_employee_apollo.organization.facebook_url,
            twitterURL: response.recipient_employee_apollo.organization.twitter_url,
            phoneNumbers: [
                response.recipient_employee_apollo.organization.sanitized_phone
            ],
            logoURL: response.recipient_employee_apollo.organization.logo_url,
            primaryDomain: response.recipient_employee_apollo.organization.primary_domain,
        }
        
        return queryRunner.getOrCreate<RecipientCompany>(RecipientCompany,{
            referenceId: response.recipient_employee_apollo.organization.id
        },recipientCompanyDto);
    }

    async createLead(response:MainResponseDto, queryRunner:CustomQueryRunner) {
        const recipientCompany = await this.createRecipientCompany(response,queryRunner);
        const phonrNumbers = response.recipient_employee_apollo.phone_numbers ? response.recipient_employee_apollo.phone_numbers.map(phone => phone.sanitized_number) : [];
        const leadDto:LeadDto={
            firstName: response.recipient_employee_apollo.first_name,
            lastName: response.recipient_employee_apollo.last_name,
            title: response.recipient_employee_apollo.title,
            email: response.recipient_employee_apollo.email,
            recipientCompany: recipientCompany,
            linkedinURL: response.recipient_employee_apollo.linkedin_url,
            twitterURL: response.recipient_employee_apollo.twitter_url,
            facebookURL: response.recipient_employee_apollo.facebook_url,
            photoURL: response.recipient_employee_apollo.photo_url,
            headline: response.recipient_employee_apollo.headline,
            city: response.recipient_employee_apollo.city,
            state: response.recipient_employee_apollo.state,
            country: response.recipient_employee_apollo.country,
            phoneNumbers: phonrNumbers,
            referenceId: response.recipient_employee_apollo.id
        }
        const lead = await queryRunner.getOrCreate<Lead>(Lead,{
            referenceId: response.recipient_employee_apollo.id
        },leadDto);

        const data:EventLeadHistoryDto = {
            lead: lead,
            response: response,
            queryRunner: queryRunner,
            personaId: response.recipient_employee_apollo.persona_id
        }

        // emitting events to store miscilenious data
        await this.leadListenerService.createLeadContactHistory(data);
        await this.leadListenerService.createLeadEducationHistory(data);
        await this.leadListenerService.createLeadEmploymentHistory(data);
        const organizationLeadDto:EventLeadHistoryDto = {
            recipientCompany: recipientCompany,
            lead: lead,
            response: response,
            queryRunner: queryRunner,
            personaId: response.recipient_employee_apollo.persona_id
        }
    
        return this.leadListenerService.createOrganizationLead(organizationLeadDto);
    }

    convertPlainTextToHtml(text: string): string {
        const paragraphs = text.split('\n\n');
        const htmlParagraphs = paragraphs.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`);
        return htmlParagraphs.join('');
    }
}
