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
    ) {}
    
    async StartTransaction(response:MainResponseDto) {
        const queryRunner = new CustomQueryRunner();
        await queryRunner.startTransaction("READ UNCOMMITTED");
        
        try{
            const generatedMessage = await this.createGenerateMessage(response,queryRunner);
            await queryRunner.commitTransaction();
            await queryRunner.release();
            return {message:"Data saved successfully"}
        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw new BadRequestException(`Failed due to ${error.message}`);
        } finally {
            await queryRunner.release();
        }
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
            queryRunner: queryRunner
        }

        // emitting events to store miscilenious data
        await this.leadListenerService.createLeadContactHistory(data);
        await this.leadListenerService.createLeadEducationHistory(data);
        await this.leadListenerService.createLeadEmploymentHistory(data);
        const organizationLead:EventLeadHistoryDto = {
            recipientCompany: recipientCompany,
            lead: lead,
            response: response,
            queryRunner: queryRunner
        }
        await this.leadListenerService.createOrganizationLead(organizationLead);
    
        return data.lead;
    }

    async createGenerateMessage(response:MainResponseDto, queryRunner:CustomQueryRunner) {
        const lead = await this.createLead(response,queryRunner);
        const campaign = await queryRunner.read<Campaign>(Campaign,{where:{id:response.campaign_id}});
        console.log(`adding lead for campaign ${campaign.id}`);
        
        if (!campaign) {
            this.logger.error(`Campaign with id ${response.campaign_id} not found`);
            throw new BadRequestException(`Campaign with id ${response.campaign_id} not found`);
        }
        
        // const rawGeneratedMessage = response.emails.filter(email => email.order === 0)[0];
        // const rawFollowupMessage = response.emails.filter(email => email.order > 0);

        // const fb = this.convertPlainTextToHtml(rawGeneratedMessage.email_body);

        // const generateMessageDto:GenerateMessageDto = {
        //     lead: lead,
        //     body: fb,
        //     subject: rawGeneratedMessage.subject_line,
        //     campaign:campaign
        // }

        // const generatedMessage = await queryRunner.create<GenerateMessage>(GenerateMessage,generateMessageDto);
        // this.logger.debug(`Generated message created with id ${generatedMessage.id}`);
        // for (const rawFollowup of rawFollowupMessage) {
            
        //     const fb = this.convertPlainTextToHtml(rawFollowup.email_body);

        //     const followupDto:RequestCreateFollowupDto ={
        //         generatedMessageId: generatedMessage.id,
        //         body: fb,
        //         order: rawFollowup.order,
        //         queryRunner: queryRunner
        //     }
        //     const followup = await this.followupService.saveFollowUp(followupDto);
        //     this.logger.debug(`Followup created with id ${followup.id}`);
        // }

        // return generatedMessage;
    }

    convertPlainTextToHtml(text: string): string {
        const paragraphs = text.split('\n\n');
        const htmlParagraphs = paragraphs.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`);
        return htmlParagraphs.join('');
    }
}
