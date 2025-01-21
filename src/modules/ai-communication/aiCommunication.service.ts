// import { Injectable, Logger } from "@nestjs/common";
// import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
// import axios, { AxiosResponse } from "axios";
// import { Events } from "src/events/events.enum";
// import { Campaign } from "../campaign-v2/entities/campaigns.entity";
// import snakecaseKeys from "snakecase-keys";
// import { instanceToPlain } from "class-transformer";
// import { ConfigService } from "@nestjs/config";
// import { URL } from "url";
// import { EmailPollDto } from "./dto/email-poll.dto";
// import { UserSignupDto } from "./dto/user-signup.dto";
// import { CommonUtils } from "src/utils/common-utils";
// import { ClassificationType } from "./enum/classfication-type.enum";
// import { QueueMessageGroup } from "../messaging-queue/enum/sqs-messages-groups.enum";
// import { QueueEvent } from "../messaging-queue/interface/queue.event.interface";
// import { ErrorEvents } from "src/common/enum/error-events.enum";
// import { HandleErrorBody } from "./dto/handle-error.dto";
// import { CampaignLeadGenerationDto } from "./dto/campaign-lead-generation.dto";
// import { ResearchParamsDto } from "./dto/research-param.dto";
// import { FindLeadsRequestDto } from "../campaign-v2/dto/ocean-search-params.dto";
// import { ResearchRequestDto } from "./dto/researc--request.dto";
// import { LeadStatus } from "../lead-management/enum/lead-status.enum";

// @Injectable()
// export class AiCommunicationService {
//     logger = new Logger(AiCommunicationService.name);
//     url: URL;

//     constructor(
//         private configService: ConfigService,
//         private readonly eventEmitter: EventEmitter2
//     ){
//         this.url = new URL(configService.get('BASE_URL_APOLO'))
//     }

//     @OnEvent(Events.SEND_CAMPAIGN_TO_AI)
//     async createCampaignAtApi(campaign: Campaign & {orgId:number,companyName:string}) {
//         this.logger.log('Sending campaign to AI');
//         const structureData = {
//             campaignDetails: {
//                 approach:"personalized",
//                 productServiceDescription: campaign.productServiceDescription,
//                 purpose: campaign.purpose,
//                 productServiceName: campaign.productServiceName,
//                 productService: campaign.productService,
//                 targetCompanyProductService: campaign.targetCompanyProductService,
//                 pricePerYearUSD: campaign.pricePerYearUSD,
//                 jobTitles: campaign.jobTitles,
//                 targetPreviousLeads: campaign.targetPreviousLeads,
//                 proofPoints: campaign.proofPoints,
//                 personas: campaign.personas,
//                 orgId: campaign.orgId,
//                 campaignId: campaign.id,
//                 companyName: campaign.companyName
//             },
//             campaignSettings: {
//                 allowSendingFrom: campaign.allowSendingFrom,
//                 allowSendingTo: campaign.allowSendingTo,
//                 followups: campaign.followups,
//                 dayOfWeek: campaign.dayOfWeek,
//             },
//             searchParameters: {
//                 keywords: campaign.keywords,
//                 locations: campaign.locations,
//                 leadPerCompany: campaign.leadPerCompany,
//                 numEmployeesRange: campaign.numEmployeesRange
//             },
//             }

//         const sendData = snakecaseKeys(instanceToPlain(structureData));

//         const url = this.url.href + 'v1/campaigns';

//         this.logger.debug(`Sending campaign to AI at ${url}`);
        
//         let response:AxiosResponse = await axios.post(url, sendData,{
//             validateStatus: () => {
//                 return true; 
//             },
//         })

//         if(response.status === 200){
//             this.logger.log('Campaign sent to AI successfully');
//         }else{
//             this.logger.error('Failed to send campaign to AI');
//             this.logger.error(response.data);
//         }

//         return response
//     }

//     @OnEvent(Events.CREATED_CAMPAIGN)
//     async sendCampaignToAI(campaign: Campaign & {orgId:number,companyName:string}) {        
//         let response:AxiosResponse = await this.createCampaignAtApi(campaign)

//         if(response.status === 200){
//             const pollDto:EmailPollDto = {
//                 campaignId: campaign.id,
//                 organizationId: campaign.orgId,
//                 numEmails: campaign.leadsPerDay
//             }
//             this.pollEmails(pollDto);
//         } else {
//             this.logger.error('Failed to send campaign to AI');
//             this.logger.error(response.data);
//         }
//     }

//     @OnEvent(Events.CREATED_CAMPAIGN_V2)
//     async sendCampaignToAIV2(campaignPayload: CampaignLeadGenerationDto) {
//         this.logger.log('Sending campaign to AI V2');
//         const { campaign, organizationId, isNewCampaign } = campaignPayload;
        
//         const structureData:FindLeadsRequestDto = {
//             peopleFilters: campaign.personParams,
//             companiesFilters: campaign.companyParams,
//             context: {
//                 campaignId: campaign.id,
//                 organizationId,
//                 parentCampaignId: campaign.parentId,
//             },
//             target: campaign.leadsPerDay
//         };
        
//         this.logger.log(`Sending search leads for campaign ${campaign.id}`);

//         const queueMessage: QueueEvent = {
//             payload: structureData,
//             groupId: isNewCampaign ? QueueMessageGroup.SEARCH_LEADS_FOR_NEW_CAMPAIGN : QueueMessageGroup.SEARCH_LEADS_FOR_EXISTING_CAMPAIGN,
//             isParallelGroup: false,
//             deduplicationId: campaign.id.toString()
//         };

//         this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, queueMessage);
//     }

//     @OnEvent(Events.PROCESS_CAMPAIGNS)
//     async pollEmails(pollDto:EmailPollDto){
//         let data = {
//             campaign_id: pollDto.campaignId,
//             org_id: pollDto.organizationId,
//             num_emails: pollDto.numEmails
//           } 

//         const url = this.url.href + 'v1/emails';
//         let response:AxiosResponse = await axios.post(url,data,{
//             validateStatus: () => {
//                 return true;
//             }
//         })
//         if(response.status === 200){
//             this.logger.log('Emails polled successfully');
//         } else {
//             this.logger.error('Failed to poll emails');
//             this.logger.error(response.data);
//         }
//     }

//     async getDataForInvitedUser( email:string ){
//         const url = this.url.href + 'v2/signup_info';
//         const data = { email }

//         const response:AxiosResponse = await axios.post(url,  data , {
//             validateStatus: () => {
//                 return true;
//             }
//         })

//         if(response.status === 200){
//             this.logger.log('Data for invited user fetched successfully');
//             const dataInCamelCase = CommonUtils.toCamelCase(response.data);
//             return dataInCamelCase as UserSignupDto;

//         } else {
//             this.logger.error('Failed to fetch data for invited user');
//             this.logger.error(response.data);
//         }
//     }

//     async classifyEmail(email:string){
//         const url = this.url.href + 'v2/classify_email';
//         const data = { email }
//         try {
//             const response:AxiosResponse = await axios.post(url, data, {
//                 validateStatus: () => {
//                 return true;
//                 }
//             })

//             if(response.status === 200){
//                 this.logger.log('Email classified successfully');
//                 return response.data.category as ClassificationType;
//             } else {
//                 this.logger.error('Failed to classify email');
//                 this.logger.error(response.data);
//                 return ClassificationType.NEUTRAL;
//             }

//         } catch (error) {
//             this.logger.error('Failed to classify email');
//             this.logger.error(error);
//             return ClassificationType.NEUTRAL;
//         }
//     }

//     // @OnEvent(Events.CREATE_RESEARCH_DATA)
//     async getResearchData(params: ResearchParamsDto ) {
//         const data:ResearchRequestDto = {
//             company_name: params.companyName,
//             lead_name: params.leadName,
//             lead_title: params.leadTitle,
//             product_service: params.productName,
//             product_service_name: params.productServiceName,
//             product_description: params.productDescription,
//             key_features: params.keyFeatures,
//             pain_points: params.painPoints,
//             proof_points: params.proofPoints,
//             context: params.context
//         };
//         this.logger.log("sending request to research data for organization lead id ", params.context.organizationLeadId )

//         const queueMessage : QueueEvent = {
//             payload: data,
//             groupId: QueueMessageGroup.RESEARCH_FOR_LEAD,
//             isParallelGroup: true,
//             deduplicationId: params.context.organizationLeadId.toString()
//         };

//         this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, queueMessage);
//     }

//     async handleError(handleErrorBody:HandleErrorBody){
//         const { context, error} = handleErrorBody;
//         switch(error){
//             case ErrorEvents.ERROR_ON_RESEARCH:

//                 this.eventEmitter.emit(Events.UPDATE_ORGANIZATION_LEAD_BY_ID, {
//                     organizationLeadId: context.organizationLeadId,
//                     organizationLeadUpdate: {
//                         leadStatus: LeadStatus.ERROR_ON_RESEARCH
//                     }
//                 })
//                 this.eventEmitter.emit(Events.START_RESEARCH_EVENT, context.organizationLeadId)
//                 break;
            
//             case ErrorEvents.ERROR_ON_WRITING_EMAIL:
//                 this.eventEmitter.emit(Events.START_WRITE_EMAIL_EVENT, context.organizationLeadId)
//                 break;
//         }
//     }

//     async searchSampleLeads(payload: FindLeadsRequestDto){
//         const url = this.url.href + "v2/find-leads-ocean-sample"

//         const response:AxiosResponse = await axios.post(url, payload, {
//             validateStatus: () => {
//                 return true;
//             }
//         })
//         return response.data
//     }
// }
