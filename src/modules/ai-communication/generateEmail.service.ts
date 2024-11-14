import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Approch } from "./entities/approch.entity";
import { GenerateEmailDto } from "./dto/generate-email.dto";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";
import { FollowupService } from "../generated-email-management/followup.service";
import { GenerateMessageDto } from "../generated-email-management/dto/create-generated-message.dto";
import { RequestCreateFollowupDto } from "../generated-email-management/dto/create-followup.dto";
import { NotificationMessage, NotificationType } from "src/common/enum/user-notification.enum";
import { ToneService } from "./service/tone.service";
import { PersonalityService } from "./service/personality.service";
import { LanguageService } from "./service/language.service";

@Injectable()
export class GenerateEmailService {
    url: URL;
    constructor(
        private configService: ConfigService,
        @InjectRepository(Approch)
        private readonly approchRepository: Repository<Approch>,
        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService,
        @Inject(FollowupService)
        private readonly followupService: FollowupService,
        private readonly eventEmitter: EventEmitter2,
        private readonly toneService: ToneService,
        private readonly personalityService: PersonalityService,
        private readonly languageService: LanguageService
    ) {
        this.url = new URL(configService.get('BASE_URL_APOLO'))
    }

    async generateEmail(generateEmailDto: GenerateEmailDto) {
        const [tone, personality, language] = await Promise.all([
            this.toneService.getToneById(generateEmailDto.toneId),
            this.personalityService.getPersonalityById(generateEmailDto.personalityId),
            this.languageService.getLanguageById(generateEmailDto.languageId)
        ])

        const sampleInput = {
            context: {
                instructions: generateEmailDto.instructions
            },
            organization_name: "Tech Solutions Ltd.",
            recipient_employee_name: "Jane Doe",
            recipient_employee_title: "Chief Operations Officer",
            recipient_company_name: "Global Manufacturing Inc.",
            product_service_description: generateEmailDto.product_service_description,
            product_service: generateEmailDto.product_service,
            pain_point: generateEmailDto.pain_point,
            key_feature: generateEmailDto.key_feature,
            proof_point: generateEmailDto.proof_point,
            research: "Global Manufacturing Inc. has been at the forefront of adopting cutting-edge technologies in their production processes. They have recently invested heavily in AI and machine learning solutions to optimize their manufacturing operations. Their COO, Jane Doe, has been vocal about the company's commitment to digital transformation, particularly in areas of predictive maintenance and quality control. Global Manufacturing Inc. has seen a 15% reduction in unplanned downtime and a 20% increase in overall equipment effectiveness (OEE) since implementing AI-driven systems. They are currently exploring advanced robotics and IoT integration to further streamline their supply chain and improve real-time decision-making capabilities.",
            approach: {
                tone: tone.prompt,
                personality: personality.prompt,
                language: language.language
            },
            product_service_name: generateEmailDto.product_service_name
        }

        const response = await axios.post(this.url.href + 'v2/write_email', sampleInput,{
            validateStatus: () => {
                return true; 
            },
        });
    
        if(response.status === 200){
            return {content: response.data};
        }else{
            console.log(JSON.stringify(response.data))
            throw new Error('Failed to generate email');
        }
    }

    async getApproaches() {
        const approaches = await this.approchRepository.find({select: ['id', 'name', 'tone', 'language', 'formality', 'wordChoice']});
        return approaches;
    }

    @OnEvent(Events.LEAD_CREATED)
    async generateEmailForLead(input) {
        const response = await axios.post(this.url.href + 'v2/write_email', input,{
            validateStatus: () => {
                return true; 
            },
        });
        if(response.status === 200){
            const mainMessage = response.data.find(dict => dict.type === 'email')

            const mainBody = this.convertPlainTextToHtml(mainMessage.body)
            const mainSubject = mainMessage.subject

            const followups = response.data.filter(dict => dict.type === 'followup')

            const generateMessageDto:GenerateMessageDto = {
                leadId: input.context.leadId,
                body: mainBody,
                subject: mainSubject,
                campaignId:input.context.campaignId,
                userOrganizationId: input.context.userOrganizationId
            }
            const generatedMessage = await this.generatedMessageService.createGeneratedMessage(generateMessageDto);

            const followupsToBeSaved = followups.map((followup)=>{
                const requestCreateFollowupDto:RequestCreateFollowupDto = {
                    generatedMessageId: generatedMessage.id,
                    body: this.convertPlainTextToHtml(followup.body),
                    subject: followup.subject,
                    order: followup.order
                }
                return this.followupService.createFollowup(requestCreateFollowupDto);
            });

            await this.followupService.insertFollowups(followupsToBeSaved);
            

            this.eventEmitter.emit(Events.NOTIFY_USER_FOR_LEAD_UPDATE, 
                { 
                    campaignId: input.context.campaignId , 
                    type: NotificationType.LEAD_EMAIL_GENERATED,
                    message: NotificationMessage.LEAD_EMAIL_GENERATED,
                    lead: input.context.lead,
                    generatedMesssage: mainSubject
            })

        } else {
            console.log('Failed to generate email');
            console.log(JSON.stringify(response.data));
        }
    }

    convertPlainTextToHtml(text: string): string {
        const paragraphs = text.split('\n\n');
        const htmlParagraphs = paragraphs.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`);
        return htmlParagraphs.join('');
    }
}
