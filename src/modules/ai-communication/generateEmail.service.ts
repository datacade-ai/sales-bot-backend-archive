// import { BadRequestException, Injectable, Logger } from "@nestjs/common";
// import { InjectRepository } from "@nestjs/typeorm";
// import { Repository } from "typeorm";
// import { Approch } from "./entities/approch.entity";
// import { GenerateEmailDto } from "./dto/generate-email.dto";
// import { ConfigService } from "@nestjs/config";
// import axios from "axios";
// import { Events } from "src/events/events.enum";
// import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
// // import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";
// // import { FollowupService } from "../generated-email-management/followup.service";
// // import { GenerateMessageDto } from "../generated-email-management/dto/create-generated-message.dto";
// // import { RequestCreateFollowupDto } from "../generated-email-management/dto/create-followup.dto";
// import { NotificationMessage, NotificationType } from "src/common/enum/user-notification.enum";
// import { ToneService } from "./service/tone.service";
// import { PersonalityService } from "./service/personality.service";
// import { LanguageService } from "./service/language.service";
// import { CampaignsV2Service } from "../campaign-v2/campaignsv2.service";
// import { LeadManagementService } from "../lead-management/leadManagement.service";
// import { CommonUtils } from "src/utils/common-utils";
// import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
// // import { EmailStatus } from "../generated-email-management/dto/statuses.enum";
// import { SaveGeneratedMessageDto, Types } from "./dto/save-email.dto";
// import { QueueEvent } from "../messaging-queue/interface/queue.event.interface";
// import { QueueMessageGroup } from "../messaging-queue/enum/sqs-messages-groups.enum";
// import { LeadStatus } from "../lead-management/enum/lead-status.enum";
// import { UpdateOrganizationLeadDto } from "../lead-management/dto/update-lead-dto";
// import { CreateLinkedinContentDto } from "../linkedin-messages/dto/create-linkedin-content.dto";
// import { LinkedinTypes } from "../linkedin-messages/entities/linkedin-content.entity";
// import { LinkedinContentService } from "../linkedin-messages/linkedin-content.service";

// @Injectable()
// export class GenerateEmailService {
//     url: URL;
//     logger = new Logger(GenerateEmailService.name)

//     constructor(
//         private configService: ConfigService,
//         @InjectRepository(Approch)
//         private readonly approchRepository: Repository<Approch>,
//         // @Inject(GeneratedMessageService)
//         // private readonly generatedMessageService: GeneratedMessageService,
//         // @Inject(FollowupService)
//         // private readonly followupService: FollowupService,
//         private readonly eventEmitter: EventEmitter2,
//         private readonly toneService: ToneService,
//         private readonly personalityService: PersonalityService,
//         private readonly languageService: LanguageService,
//         private readonly campaignsV2Service: CampaignsV2Service,
//         private readonly leadManagementService: LeadManagementService,
//         // private readonly leadTransaction: LeadTransaction,
//         private readonly linkedinContentService: LinkedinContentService

//     ) {
//         this.url = new URL(configService.get('BASE_URL_APOLO'))
//     }

//     // // eslint-disable-next-line @typescript-eslint/no-explicit-any
//     // private createFollowups(followups:any[], generatedMessageId:number){
//     //     return followups.map((followup)=>{
//     //         const requestCreateFollowupDto:RequestCreateFollowupDto = {
//     //             generatedMessageId,
//     //             body: this.convertPlainTextToHtml(followup.body),
//     //             subject: followup.subject,
//     //             order: followup.order
//     //         }
//     //         return this.followupService.createFollowup(requestCreateFollowupDto);
//     //     });
//     // }

//     async generateEmail(generateEmailDto: GenerateEmailDto) {
//         const [tone, personality, language] = await Promise.all([
//             this.toneService.getToneById(generateEmailDto.toneId),
//             this.personalityService.getPersonalityById(generateEmailDto.personalityId),
//             this.languageService.getLanguageById(generateEmailDto.languageId)
//         ])

//         const sampleInput = {
//             context: {
//                 instructions: generateEmailDto.instructions
//             },
//             organization_name: "Tech Solutions Ltd.",
//             recipient_employee_name: "Jane Doe",
//             recipient_employee_title: "Chief Operations Officer",
//             recipient_company_name: "Global Manufacturing Inc.",
//             product_service_description: generateEmailDto.product_service_description,
//             product_service: generateEmailDto.product_service,
//             pain_point: generateEmailDto.pain_point,
//             key_feature: generateEmailDto.key_feature,
//             proof_point: generateEmailDto.proof_point,
//             research: "",
//             approach: {
//                 tone: tone.prompt,
//                 personality: personality.prompt,
//                 language: language.language
//             },
//             product_service_name: generateEmailDto.product_service_name
//         }

//         const response = await axios.post(this.url.href + 'v2/write_email', sampleInput,{
//             validateStatus: () => {
//                 return true; 
//             },
//         });
    
//         if(response.status === 200){
//             return {content: response.data.contents};
//         }else{
//             console.log(JSON.stringify(response.data))
//             throw new Error('Failed to generate email');
//         }
//     }

//     async getApproaches() {
//         const approaches = await this.approchRepository.find({select: ['id', 'name', 'tone', 'language', 'formality', 'wordChoice']});
//         return approaches;
//     }
    
//     extractEmailsFromTheResponse(data: SaveGeneratedMessageDto ){
//         const mainMessage = data.contents.find(dict => dict.type === 'email')
//         const context = data.context

//         const mainBody = this.convertPlainTextToHtml(mainMessage.body)
//         const mainSubject = mainMessage.subject

//         const generatedMessageDto:GenerateMessageDto = {
//             leadId: context.leadId,
//             body: mainBody,
//             subject: mainSubject,
//             campaignId:context.campaignId,
//             userOrganizationId: context.userOrganizationId
//         }

//         const followups = data.contents.filter(dict => dict.type === 'followup')


//         return { generatedMessageDto, followups }
//     }

//     // eslint-disable-next-line @typescript-eslint/no-explicit-any
//     async writeEmailApi( input:any ){
//         const response = await axios.post<SaveGeneratedMessageDto>(this.url.href + 'v2/write_email', input,{
//             validateStatus: () => {
//                 return true; 
//             },
//         });

//         if (response.status !== 200) {
//             this.logger.error('Failed to generate email');
//             this.logger.log(response.data)
//             throw new BadRequestException(response.data)
//         }
//         const mainMessage = response.data.contents.find(dict => dict.type === 'email')

//         const mainBody = this.convertPlainTextToHtml(mainMessage.body)
//         const mainSubject = mainMessage.subject

//         const generatedMessageDto:GenerateMessageDto = {
//             leadId: input.context.leadId,
//             body: mainBody,
//             subject: mainSubject,
//             campaignId:input.context.campaignId,
//             userOrganizationId: input.context.userOrganizationId
//         }

//         const followups = response.data.contents.filter(dict => dict.type === 'followup')
//         const linkedinContent = await this.extractLinkedinContent(response.data)

//         return { generatedMessageDto, followups, linkedinContent }
//     }

//     async extractLinkedinContent(content:SaveGeneratedMessageDto){
//         const returnData:CreateLinkedinContentDto[] = []
//         const mainMessage = content.contents.find(dict => dict.type === Types.LINKEDIN_MESSAGE)
//         const followups = content.contents.filter(dict => dict.type === Types.LINKEDIN_FOLLOWUP)
//         const connectionMessage = content.contents.find(dict => dict.type === Types.LINKEDIN_CONNECTION_MESSAGE)

//         const organizationLead = await this.leadManagementService.getOrganizationLeadWithLatestCampaign(content.context.campaignId, content.context.leadId)

//         if(mainMessage){
//             returnData.push({
//                 type: LinkedinTypes.LINKEDIN_MESSAGE,
//                 body: mainMessage.body,
//                 subject: mainMessage.subject,
//                 organizationLeadId: organizationLead.id,
//                 userOrganizationId: content.context.userOrganizationId
//             })
//         }

//         if(connectionMessage){
//             returnData.push({
//                 type: LinkedinTypes.LINKEDIN_CONNECTION_MESSAGE,
//                 body: connectionMessage.body,
//                 organizationLeadId: organizationLead.id,
//                 userOrganizationId: content.context.userOrganizationId
//             })
//         }

//         if (followups.length > 0) {
//             returnData.push(...followups.map(followup => ({
//                 type: LinkedinTypes.LINKEDIN_FOLLOWUP,
//                 body: followup.body,
//                 organizationLeadId: organizationLead.id,
//                 userOrganizationId: content.context.userOrganizationId,
//                 order: followup.order
//             })));
//         }

//         return returnData
//     }

//     async processContent(content:SaveGeneratedMessageDto){
//         await this.saveGeneratedMessage(content);
//         const linkedinContent = await this.extractLinkedinContent(content)
//         await this.linkedinContentService.bulkCreateLinkedinContent(linkedinContent)
//     }

//     async saveGeneratedMessage(saveGeneratedMessageDto: SaveGeneratedMessageDto){
//         const { generatedMessageDto, followups } = this.extractEmailsFromTheResponse(saveGeneratedMessageDto);

//         const generatedMessage = await this.generatedMessageService.createGeneratedMessage(generatedMessageDto);
//         const followupsToBeSaved = this.createFollowups(followups, generatedMessage.id);
//         await this.followupService.insertFollowups(followupsToBeSaved);

//         const updateOrganizationLeadDto:UpdateOrganizationLeadDto = {
//             leadId: generatedMessage.leadId,
//             campaignId: generatedMessage.campaignId,
//             organizationLeadUpdate: {
//                 leadStatus: LeadStatus.EMAIL_GENERATED
//             }
//         }

//         this.eventEmitter.emit(Events.UPDATE_ORGANIZATION_LEAD, updateOrganizationLeadDto )

//         this.eventEmitter.emit(Events.NOTIFY_USER_FOR_LEAD_UPDATE, 
//             { 
//                 campaignId: saveGeneratedMessageDto.context.campaignId , 
//                 type: NotificationType.LEAD_EMAIL_GENERATED,
//                 message: NotificationMessage.LEAD_EMAIL_GENERATED,
//                 lead: saveGeneratedMessageDto.context.lead,
//                 generatedMesssage: generatedMessageDto.subject
//         })
//     }

//     @OnEvent(Events.LEAD_CREATED)
//     async generateEmailForLead(input) {
//        const organizationLeadId = input.context.organizationLeadId as number

//        const queueMessage: QueueEvent ={
//         payload: input,
//         deduplicationId: organizationLeadId.toString(),
//         groupId: QueueMessageGroup.WRITE_EMAIL_FOR_LEAD,
//         isParallelGroup: true
//        }

//        this.eventEmitter.emit(Events.SEND_MESSAGE_TO_QUEUE, queueMessage )
//     }

//     async regenerateEmailForLead(campaignId: number, leadId: number) {
//         const [generatedMessage, organizationLeadWithRelations] = await Promise.all([
//             this.generatedMessageService.generatedMessageForRegenaration(campaignId, leadId),
//             this.leadManagementService.getOrganizationLeadWithLatestCampaign(campaignId, leadId)
//         ]);

//         if ( generatedMessage && generatedMessage.status != EmailStatus.PENDING) {
//             throw new BadRequestException("only pending emails can be regenerated")
//         }

//         const campaign = await this.campaignsV2Service.getLatestCampaignByParentId(organizationLeadWithRelations.campaign.parentId);

//         const random = CommonUtils.selectRandomFromArray(campaign.painPoints.length);
//         const randomProofPoint = CommonUtils.selectRandomFromArray(campaign.proofPoints.length);
//         const formattedTalkingPoints = ""

//         const generateEmailPayload = {
//             context: {
//                 instructions: campaign.approachInstructions,
//                 leadId: organizationLeadWithRelations.lead.id,
//                 campaignId: organizationLeadWithRelations.campaign.id,
//                 lead: organizationLeadWithRelations.lead,
//                 userOrganizationId: organizationLeadWithRelations.userOrganizationId
//             },
//             organization_name: organizationLeadWithRelations.organization.name,
//             recipient_employee_name: organizationLeadWithRelations.lead.firstName + " " + organizationLeadWithRelations.lead.lastName,
//             recipient_employee_title: organizationLeadWithRelations.lead.title,
//             recipient_company_name: organizationLeadWithRelations.recipientCompany?.companyName || organizationLeadWithRelations.lead.domain,
//             product_service_description: campaign.productServiceDescription,
//             product_service: campaign.productService,
//             product_service_name: campaign.productServiceName,
//             pain_point: campaign.painPoints[random],
//             key_feature: campaign.keyFeatures[random],
//             proof_point: campaign.proofPoints[randomProofPoint],
//             research: formattedTalkingPoints,
//             approach: {
//                 tone: campaign.tone.prompt,
//                 personality: campaign.personality.prompt,
//                 language: campaign.language.language
//             },
//         };

//         const queryRunner = new CustomQueryRunner();
//         const { generatedMessageDto, followups, linkedinContent } = await this.writeEmailApi(generateEmailPayload);

//         try {
//             await queryRunner.startTransaction("READ UNCOMMITTED");
//             generatedMessageDto.userOrganizationId = organizationLeadWithRelations.userOrganizationId;

//             if ( generatedMessage ) {
//                 generatedMessageDto.createdAt = generatedMessage.createdAt;
//                 await this.followupService.deleteFollowups(queryRunner, generatedMessage.id)
//                 await this.generatedMessageService.deleteGeneratedMessage(queryRunner, generatedMessage.id)
//             }

//             const newGeneratedMessage = await this.generatedMessageService.createGeneratedMessageViaQueryRunner(queryRunner,generatedMessageDto,organizationLeadWithRelations.userOrganizationId);
//             const followupsToBeSaved = this.createFollowups(followups, newGeneratedMessage.id);
//             await this.followupService.createFollowupsViaQueryRunner(queryRunner,followupsToBeSaved);

//             await this.linkedinContentService.discardMessagesByOrganizationLeadId(organizationLeadWithRelations.id);
//             await this.linkedinContentService.removeLinkedinContentByOrganizationLeadId(organizationLeadWithRelations.id);
//             await this.linkedinContentService.createLinkedinContentViaQueryRunner(queryRunner, linkedinContent);

//             await queryRunner.commitTransaction();

//         } catch (error) {
//             queryRunner.rollbackTransaction();
//             throw new BadRequestException(error)

//         } finally {
//             await queryRunner.release();
//         }
//     }

//     convertPlainTextToHtml(text: string): string {
//         const paragraphs = text.split('\n\n');
//         const htmlParagraphs = paragraphs.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`);
//         return htmlParagraphs.join('');
//     }
// }
