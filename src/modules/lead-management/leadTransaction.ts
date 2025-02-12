import { Inject, Injectable, Logger } from '@nestjs/common';
import { MainResponseDto } from './dto/lead-transaction/main-response.dto';
import { CustomQueryRunner } from 'src/db-transaction-manager/queryRunner.service';

// import { Lead } from 'src/modules/lead-management/entities/leads.entity';
import { RecipientCompany } from 'src/modules/recipient-company/entities/recipientCompany.entity';
import { RecipientCompanyDto } from 'src/modules/recipient-company/dto/create-recepient-company.dto';
// import { LeadDto } from 'src/modules/lead-management/dto/create-lead.dto';
// import { EventLeadHistoryDto } from 'src/modules/lead-management/dto/event-lead-employment-history.dto';
import { LeadListenerService } from 'src/modules/lead-management/leadListner.service';
import { OrganizationLead } from 'src/modules/lead-management/entities/organizationLeads.entity';
import { Events } from 'src/events/events.enum';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
// import { NotificationMessage, NotificationType } from 'src/common/enum/user-notification.enum';
import { LeadCreationRequestDto } from './dto/lead-transaction/lead-creation-request.dto';
// import { EventLeadHistoryDtoV2 } from 'src/modules/lead-management/dto/event-lead-dto-v2';
import { CommonUtils } from 'src/utils/common-utils';
// import { LeadSource } from './enum/lead-source';
import { WriteEmailRequestDto } from '../content/dto/write-email-request.dto';

@Injectable()
export class LeadTransaction {

    logger = new Logger('LeadTransaction');

    constructor(    
        @Inject(LeadListenerService)
        private readonly leadListenerService: LeadListenerService,

        @Inject(EventEmitter2)
        private readonly eventEmitter: EventEmitter2,
    ) {}
    
    async StartTransaction(response:MainResponseDto) {
        console.log(response)
        // const queryRunner = new CustomQueryRunner();
        // await queryRunner.startTransaction("READ UNCOMMITTED");
        
        // try{
        //     const organizationLead = await this.createLead(response,queryRunner);

        //     this.eventEmitter.emit(Events.NOTIFY_USER_FOR_LEAD_UPDATE, 
        //         { 
        //             campaignId: organizationLead.campaign.id , 
        //             type: NotificationType.LEAD_CREATED,
        //             message: NotificationMessage.LEAD_CREATED , 
        //             lead: organizationLead.lead
        //         });

        //     return await this.generateResearch(queryRunner,organizationLead.id);
        // } catch (error) {
        //     await queryRunner.rollbackTransaction();
        //     this.logger.error(error.message)
        //     this.logger.error(error.stack)
        //     throw new BadRequestException(`Failed due to ${error.message}`);
        // } finally {
        //     await queryRunner.release();
        // }
    }

    async StartTransactionV2(leadCreationRequestDto:LeadCreationRequestDto) {
        console.log(leadCreationRequestDto)
        // const queryRunner = new CustomQueryRunner();
        // await queryRunner.startTransaction("READ UNCOMMITTED");
        
        // try{
        //     const organizationLead = await this.createLeadFromDto(leadCreationRequestDto,queryRunner);
            
        //     this.eventEmitter.emit(Events.NOTIFY_USER_FOR_LEAD_UPDATE, 
        //         { 
        //             campaignId: organizationLead.campaignId , 
        //             type: NotificationType.LEAD_CREATED,
        //             message: NotificationMessage.LEAD_CREATED , 
        //             lead: organizationLead.lead
        //         });
            
        //     this.eventEmitter.emit(Events.UPDATE_LEAD_GENERATION_COUNT, organizationLead.campaignId)
            
        //     return await this.generateResearch(queryRunner,organizationLead.id);
        // } catch (error) {
        //     await queryRunner.rollbackTransaction();
        //     console.log(error)
        //     this.logger.error(error.message)
        //     this.logger.error(error.stack)
        //     throw new BadRequestException(`Failed due to ${error.message}`);
        // } finally {
        //     await queryRunner.release();
        // }
    }

    async generateResearch(queryRunner:CustomQueryRunner,organizationLeadId:number){
        const organizationLeadWithRelations = await queryRunner.read(OrganizationLead,{
            where:{
                id:organizationLeadId
            },
            relations:{
                lead:true,
                organization:true,
                recipientCompany:true,
                campaign:{
                    approach:true,
                    tone:true,
                    personality:true,
                    language:true
                }
            }
        });

        await queryRunner.commitTransaction();
        await queryRunner.release();
        
        this.eventEmitter.emit(Events.CREATE_RESEARCH_DATA ,{
            context:{
                organizationLeadId: organizationLeadWithRelations.id,
                userOrganizationId: organizationLeadWithRelations.userOrganizationId
            },
            companyName: organizationLeadWithRelations.recipientCompany?.companyName,
            companyDescription: `sources ${organizationLeadWithRelations.recipientCompany?.twitterURL} ${organizationLeadWithRelations.recipientCompany?.facebookURL} ${organizationLeadWithRelations.recipientCompany?.linkedinURL} ${organizationLeadWithRelations.recipientCompany?.website}`,
            companyWebsite: organizationLeadWithRelations.recipientCompany?.website,
            companyDomain: organizationLeadWithRelations.recipientCompany?.primaryDomain,
            leadName: organizationLeadWithRelations.lead.firstName + " " + organizationLeadWithRelations.lead.lastName,
            leadTitle: organizationLeadWithRelations.lead.title,
            productName: organizationLeadWithRelations.campaign.productService,
            productDescription: organizationLeadWithRelations.campaign.productServiceDescription,
            productServiceName: organizationLeadWithRelations.campaign.productServiceName,
            keyFeatures: organizationLeadWithRelations.campaign.keyFeatures,
            painPoints: organizationLeadWithRelations.campaign.painPoints,
            proofPoints: organizationLeadWithRelations.campaign.proofPoints
        })    

        return { message:"Data saved successfully" }
    }

    @OnEvent(Events.START_RESEARCH_EVENT)
    async startResearchEvent(organizationLeadId:number){
        this.logger.log("starting research event")
        const queryRunner = new CustomQueryRunner();
        await this.generateResearch(queryRunner,organizationLeadId)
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
        console.log(response,queryRunner)
        // this.logger.log("creating lead")
        // const recipientCompany = await this.createRecipientCompany(response,queryRunner);
        // const phonrNumbers = response.recipient_employee_apollo.phone_numbers ? response.recipient_employee_apollo.phone_numbers.map(phone => phone.sanitized_number) : [];
        // const leadDto:LeadDto={
        //     firstName: response.recipient_employee_apollo.first_name,
        //     lastName: response.recipient_employee_apollo.last_name,
        //     title: response.recipient_employee_apollo.title,
        //     email: response.recipient_employee_apollo.email,
        //     recipientCompany: recipientCompany,
        //     linkedinURL: response.recipient_employee_apollo.linkedin_url,
        //     twitterURL: response.recipient_employee_apollo.twitter_url,
        //     facebookURL: response.recipient_employee_apollo.facebook_url,
        //     photoURL: response.recipient_employee_apollo.photo_url,
        //     headline: response.recipient_employee_apollo.headline,
        //     city: response.recipient_employee_apollo.city,
        //     state: response.recipient_employee_apollo.state,
        //     country: response.recipient_employee_apollo.country,
        //     phoneNumbers: phonrNumbers,
        //     referenceId: response.recipient_employee_apollo.id,
        //     leadSource: LeadSource.LEAD_DATABASE
        // }

        // // const lead = await queryRunner.getOrCreate<Lead>(
        // //     Lead,
        // //     [
        // //         { referenceId: response.recipient_employee_apollo.id },
        // //         { email: response.recipient_employee_apollo.email }
        // //     ],
        // //     leadDto
        // // );

        // const data:EventLeadHistoryDto = {
        //     // lead: lead,
        //     response: response,
        //     queryRunner: queryRunner,
        //     personaId: response.recipient_employee_apollo.persona_id
        // }

        // // emitting events to store miscilenious data
        // await this.leadListenerService.createLeadContactHistory(data);
        // await this.leadListenerService.createLeadEducationHistory(data);
        // await this.leadListenerService.createLeadEmploymentHistory(data);
        // const organizationLeadDto:EventLeadHistoryDto = {
        //     recipientCompany: recipientCompany,
        //     lead: lead,
        //     response: response,
        //     queryRunner: queryRunner,
        //     personaId: response.recipient_employee_apollo.persona_id
        // }
        
        // return this.leadListenerService.createOrganizationLead(organizationLeadDto);
    }

    //Function for creating lead via V2 API
    async createLeadFromDto(leadCreationRequestDto: LeadCreationRequestDto, queryRunner: CustomQueryRunner) {
        console.log(leadCreationRequestDto,queryRunner)
        // const { context, lead: leadCreationDto } = leadCreationRequestDto;
        // this.logger.log("creating lead from V2 API");
        
        // // Create recipient company from DTO data
        // const recipientCompanyDto: RecipientCompanyDto = {
        //     companyName: leadCreationDto.recipient_company.name,
        //     referenceId: leadCreationDto.recipient_company.id,
        //     website: leadCreationDto.recipient_company.website_url,
        //     linkedinURL: leadCreationDto.recipient_company.linkedin_url,
        //     facebookURL: leadCreationDto.recipient_company.facebook_url,
        //     twitterURL: leadCreationDto.recipient_company.twitter_url,
        //     phoneNumbers: leadCreationDto.recipient_company.phone_number ? [leadCreationDto.recipient_company.phone_number] : [],
        //     logoURL: leadCreationDto.recipient_company.logo_url,
        //     primaryDomain: leadCreationDto.recipient_company.domain,
        // };
    
        // const recipientCompany = await queryRunner.getOrCreate<RecipientCompany>(
        //     RecipientCompany,
        //     { referenceId: leadCreationDto.recipient_company.id },
        //     recipientCompanyDto
        // );
    
        // // Create lead from DTO data
        // const leadDto: LeadDto = {
        //     firstName: leadCreationDto.first_name,
        //     lastName: leadCreationDto.last_name,
        //     title: leadCreationDto.title,
        //     email: leadCreationDto.email,
        //     recipientCompany: recipientCompany,
        //     linkedinURL: leadCreationDto.linkedin_url,
        //     twitterURL: leadCreationDto.twitter_url,
        //     facebookURL: leadCreationDto.facebook_url,
        //     photoURL: leadCreationDto.photo_url,
        //     headline: leadCreationDto.headline,
        //     city: leadCreationDto.city,
        //     state: leadCreationDto.state,
        //     country: leadCreationDto.country,
        //     phoneNumbers: leadCreationDto.phone_numbers || [],
        //     referenceId: leadCreationDto.id,
        //     mxRecords: leadCreationDto.mx_records,
        //     smtpProvider: leadCreationDto.smtp_provider
        // };
    
        // const lead = await queryRunner.getOrCreate<Lead>(
        //     Lead,
        //     [
        //         { referenceId: leadCreationDto.id },
        //         { email: leadCreationDto.email }
        //     ],
        //     leadDto
        // );

        // await this.leadListenerService.REDACTED(queryRunner,lead,leadCreationDto.lead_employment_history);
       
        // const organizationLeadDto: EventLeadHistoryDtoV2 = {
        //     recipientCompany,
        //     lead,
        //     response: context,
        //     queryRunner
        // };
    
        // return this.leadListenerService.createOrganizationLeadV2(organizationLeadDto);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    formatTalkingPoints(talkingPoints: Record<string, any>) {
        if (!talkingPoints?.research_report) {
            const basicInfo = talkingPoints.basic_info || [];
            const researchResults = talkingPoints.research_results || [];
            
            return [...basicInfo, ...researchResults]
            .map(point => `question: ${point.question} answer: ${point.answer}`)
            .join('\n');
        } else {
            return talkingPoints.research_report
        }
    }


    @OnEvent(Events.SEND_EMAIL_EVENT_TO_AI)
    async sendEmailEventToAi( organizationLeadWithRelations: OrganizationLead){
        this.logger.log("sending email event to AI")

        const { lead } = organizationLeadWithRelations;

        const random = CommonUtils.selectRandomFromArray(organizationLeadWithRelations.campaign.painPoints.length);
        const randomProofPoint = CommonUtils.selectRandomFromArray(organizationLeadWithRelations.campaign.proofPoints.length);
        
        const formattedTalkingPoints = this.formatTalkingPoints(organizationLeadWithRelations.talkingPoints);

        //TODO: remove the whole lead object from the context
        
        const generateEmailPayload: WriteEmailRequestDto = {
            context: {
                instructions: organizationLeadWithRelations.campaign.approachInstructions,
                leadId: organizationLeadWithRelations.lead.id,
                campaignId: organizationLeadWithRelations.campaign.id,
                lead,
                userOrganizationId: organizationLeadWithRelations.userOrganizationId,
                organizationLeadId: organizationLeadWithRelations.id
            },
            organization_name: organizationLeadWithRelations.organization.name,
            recipient_employee_name: organizationLeadWithRelations.lead.firstName + " " + organizationLeadWithRelations.lead.lastName,
            recipient_employee_title: organizationLeadWithRelations.lead.title,
            recipient_company_name: organizationLeadWithRelations.recipientCompany?.companyName || organizationLeadWithRelations.lead.domain,
            product_service_description: organizationLeadWithRelations.campaign.productServiceDescription,
            product_service: organizationLeadWithRelations.campaign.productService,
            product_service_name: organizationLeadWithRelations.campaign.productServiceName,
            pain_point: organizationLeadWithRelations.campaign.painPoints[random],
            key_feature: organizationLeadWithRelations.campaign.keyFeatures[random],
            proof_point: organizationLeadWithRelations.campaign.proofPoints[randomProofPoint],
            research: formattedTalkingPoints,
            approach: {
                tone: organizationLeadWithRelations.campaign.tone.prompt,
                personality: organizationLeadWithRelations.campaign.personality.prompt,
                language: organizationLeadWithRelations.campaign.language.language
            },
        };

        this.logger.log("emitting email event to AI")
        
        this.eventEmitter.emit(Events.LEAD_CREATED,  generateEmailPayload );
    }
}
