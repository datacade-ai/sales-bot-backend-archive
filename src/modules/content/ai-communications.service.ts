import { ConfigService } from "@nestjs/config";
import { Injectable } from "@nestjs/common";
import { LanguageService } from "./service/language.service";
import { PersonalityService } from "./service/personality.service";
import { ToneService } from "./service/tone.service";
import { GenerateSampleDto } from "./dto/generate-sample.dto";
import axios, { AxiosResponse } from "axios";
import { GenerateContentDto } from "./dto/generate-content.dto";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { ContentService } from "./content.service";
import { Logger } from "@nestjs/common";
import { ResearchParamsDto } from "./dto/research-param.dto";
import { ResearchRequestDto } from "./dto/research-request.dto";
import { SqsService } from "./sqs.service";
import { ErrorEvents } from "src/common/enum/error-events.enum";
import { LeadStatus } from "../lead-management/platform/enum/lead-status.enum";
import { HandleErrorBody } from "./dto/handle-error.dto";
import { FindLeadsRequestDto } from "./dto/find-lead.dto";
import { CommonUtils } from "src/utils/common-utils";
import { ClassificationType } from "./enums/classfication-type.enum";
import { UserSignupDto } from "./dto/user-signup.dto";
import { CampaignLeadGenerationDto } from "./dto/campaign-lead-generation.dto";
import { QueueEvent } from "../messaging-queue/interface/queue.event.interface";
import { QueueMessageGroup } from "../messaging-queue/enum/sqs-messages-groups.enum";
import { WriteEmailRequestDto } from "./dto/write-email-request.dto";
import { LeadManagementService } from "../lead-management/platform/service/leadManagement.service";

@Injectable()
export class AiCommunicationsService {
    private url: URL;
    private readonly logger = new Logger(AiCommunicationsService.name);
    constructor(
        private readonly configService: ConfigService,
        private readonly toneService: ToneService,
        private readonly personalityService: PersonalityService,
        private readonly languageService: LanguageService,
        private readonly contentService: ContentService,
        private readonly eventEmitter: EventEmitter2,
        private readonly sqsService: SqsService,
        private readonly leadManagementService: LeadManagementService
    ){
        this.url = new URL(this.configService.get('BASE_URL_APOLO'));
    }

    async generateSampleContent(generateContentDto: GenerateSampleDto){
        const [tone, personality, language] = await Promise.all([
            this.toneService.getToneById(generateContentDto.toneId),
            this.personalityService.getPersonalityById(generateContentDto.personalityId),
            this.languageService.getLanguageById(generateContentDto.languageId)
        ])

        const sampleInput: GenerateContentDto = {
            context: {
                instructions: generateContentDto.instructions,
                organizationLeadId: 0,
                userOrganizationId: 0
            },
            organization_name: "Tech Solutions Ltd.",
            recipient_employee_name: "Jane Doe",
            recipient_employee_title: "Chief Operations Officer",
            recipient_company_name: "Global Manufacturing Inc.",
            product_service_description: generateContentDto.product_service_description,
            product_service: generateContentDto.product_service,
            pain_point: generateContentDto.pain_point,
            key_feature: generateContentDto.key_feature,
            proof_point: generateContentDto.proof_point,
            research: "",
            approach: {
                tone: tone.prompt,
                personality: personality.prompt,
                language: language.language
            },
            product_service_name: generateContentDto.product_service_name
        }

        return this.generateEmailRequestHttp(sampleInput);
    }

    async generateEmailForLead(input:GenerateContentDto){
        const response = await this.generateEmailRequestHttp(input);
        
        this.contentService.createBulkContent({
            contents: response.contents, 
            context: {
                organizationLeadId: input.context.organizationLeadId,
                userOrganizationId: input.context.userOrganizationId
            }
        });
    }

    @OnEvent(Events.CREATE_RESEARCH_DATA)
    async getResearchData(params: ResearchParamsDto ) {
        const data:ResearchRequestDto = {
            company_name: params.companyName,
            lead_name: params.leadName,
            lead_title: params.leadTitle,
            product_service: params.productName,
            product_service_name: params.productServiceName,
            product_description: params.productDescription,
            key_features: params.keyFeatures,
            pain_points: params.painPoints,
            proof_points: params.proofPoints,
            context: params.context
        };
        this.logger.log("sending request to research data for organization lead id ", params.context.organizationLeadId )

        this.sqsService.sendResearchData(data);
    }

    async handleError(handleErrorBody:HandleErrorBody){
        const { context, error} = handleErrorBody;
        switch(error){
            case ErrorEvents.ERROR_ON_RESEARCH:

                this.eventEmitter.emit(Events.UPDATE_ORGANIZATION_LEAD_BY_ID, {
                    organizationLeadId: context.organizationLeadId,
                    organizationLeadUpdate: {
                        leadStatus: LeadStatus.ERROR_ON_RESEARCH
                    }
                })
                this.eventEmitter.emit(Events.START_RESEARCH_EVENT, context.organizationLeadId)
                break;
            
            case ErrorEvents.ERROR_ON_WRITING_EMAIL:
                this.eventEmitter.emit(Events.START_WRITE_EMAIL_EVENT, context.organizationLeadId)
                break;
        }
    }

    async generateEmailRequestHttp(generateContentDto: GenerateContentDto){
        const response = await axios.post(this.url.href + 'v2/write_email', generateContentDto,{
            validateStatus: () => {
                return true; 
            },
        });
    
        if(response.status === 200){
            return response.data;
        }else{
            console.log(JSON.stringify(response.data))
            throw new Error(JSON.stringify(response.data));
        }
    }

    async searchSampleLeads(payload: FindLeadsRequestDto){
        const url = this.url.href + "v2/find-leads-ocean-sample"

        const response:AxiosResponse = await axios.post(url, payload, {
            validateStatus: () => {
                return true;
            }
        })
        return response.data
    }
    
    async getDataForInvitedUser( email:string ){
        const url = this.url.href + 'v2/signup_info';
        const data = { email }

        const response:AxiosResponse = await axios.post(url,  data , {
            validateStatus: () => {
                return true;
            }
        })

        if(response.status === 200){
            this.logger.log('Data for invited user fetched successfully');
            const dataInCamelCase = CommonUtils.toCamelCase(response.data);
            return dataInCamelCase as UserSignupDto;

        } else {
            this.logger.error('Failed to fetch data for invited user');
            this.logger.error(response.data);
        }
    }

    async classifyEmail(email:string){
        const url = this.url.href + 'v2/classify_email';
        const data = { email }
        try {
            const response:AxiosResponse = await axios.post(url, data, {
                validateStatus: () => {
                return true;
                }
            })

            if(response.status === 200){
                this.logger.log('Email classified successfully');
                return response.data.category as ClassificationType;
            } else {
                this.logger.error('Failed to classify email');
                this.logger.error(response.data);
                return ClassificationType.NEUTRAL;
            }

        } catch (error) {
            this.logger.error('Failed to classify email');
            this.logger.error(error);
            return ClassificationType.NEUTRAL;
        }
    }

    // @OnEvent(Events.CREATED_CAMPAIGN_V2)
    async sendCampaignToAIV2(campaignPayload: CampaignLeadGenerationDto) {
        this.logger.log('Sending campaign to AI V2');
        const { campaign, organizationId, isNewCampaign } = campaignPayload;

        if (!campaign.targetPreviousLeads){
            this.logger.log(`Campaign ${campaign.id} does not target previous leads`);
            const previousLeadsIds = await this.leadManagementService.getLeadReferenceIdsByOrganizationId(organizationId)
            console.log(previousLeadsIds)
            campaign.personParams.excludeIds = previousLeadsIds
        }
        
        const structureData:FindLeadsRequestDto = {
            peopleFilters: campaign.personParams,
            companiesFilters: campaign.companyParams,
            context: {
                campaignId: campaign.id,
                organizationId,
                parentCampaignId: campaign.parentId,
            },
            target: campaign.leadsPerDay
        };
        
        this.logger.log(`Sending search leads for campaign ${campaign.id}`);

        const queueMessage: QueueEvent = {
            payload: structureData,
            groupId: isNewCampaign ? QueueMessageGroup.SEARCH_LEADS_FOR_NEW_CAMPAIGN : QueueMessageGroup.SEARCH_LEADS_FOR_EXISTING_CAMPAIGN,
            isParallelGroup: false,
            deduplicationId: campaign.id.toString()
        };

        this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, queueMessage);
    }

    @OnEvent(Events.LEAD_CREATED)
    async sendEmailData(data:WriteEmailRequestDto){
        await this.sqsService.sendEmailData(data);
    }

    formatTalkingPoints(talkingPoints: Record<string, string>) {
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

    async rewriteEmail(organizationLeadId:number){
        const organizationLeadWithRelations = await this.contentService.getLeadInfoForRewriteEmail(organizationLeadId);
        const random = CommonUtils.selectRandomFromArray(organizationLeadWithRelations.campaign.painPoints.length);
        const randomProofPoint = CommonUtils.selectRandomFromArray(organizationLeadWithRelations.campaign.proofPoints.length);
        
        const formattedTalkingPoints = this.formatTalkingPoints(organizationLeadWithRelations.talkingPoints);

        //TODO: remove the whole lead object from the context
        
        const generateEmailPayload: GenerateContentDto = {
            context: {
                instructions: organizationLeadWithRelations.campaign.approachInstructions,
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

        await this.generateEmailForLead(generateEmailPayload);
    }
}