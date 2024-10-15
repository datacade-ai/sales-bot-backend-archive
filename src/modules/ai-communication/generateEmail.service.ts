import { forwardRef, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Approch } from "./entities/approch.entity";
import { GenerateEmailDto } from "./dto/generate-email.dto";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { CampaignsV2Service } from "../campaign-v2/campaignsv2.service";
import { Events } from "src/events/events.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { GeneratedMessageService } from "../generated-email-management/generatedMessage.service";
import { FollowupService } from "../generated-email-management/followup.service";
import { GenerateMessageDto } from "../generated-email-management/dto/create-generated-message.dto";
import { RequestCreateFollowupDto } from "../generated-email-management/dto/create-followup.dto";
import { NotificationMessage, NotificationType } from "src/common/enum/user-notification.enum";

@Injectable()
export class GenerateEmailService {
    url: URL;
    constructor(
        private configService: ConfigService,

        @InjectRepository(Approch)
        private readonly approchRepository: Repository<Approch>,

        @Inject(forwardRef(()=>CampaignsV2Service))
        private readonly campaignV2Service: CampaignsV2Service,

        @Inject(GeneratedMessageService)
        private readonly generatedMessageService: GeneratedMessageService,

        @Inject(FollowupService)
        private readonly followupService: FollowupService,

        private readonly eventEmitter: EventEmitter2
    ) {
        this.url = new URL(configService.get('BASE_URL_APOLO'))
    }

    async generateEmail(generateEmailDto: GenerateEmailDto) {
        const approch = await this.approchRepository.findOne({where: {name: generateEmailDto.name}})

        if (generateEmailDto.saveCheckpoint === true && generateEmailDto.campaignId) {
            await this.campaignV2Service.saveCampaignApproach(generateEmailDto.campaignId, approch.id, generateEmailDto.instructions)
            return {message: "Campaign approach saved successfully"}
        }

        const sampleInput = {
            context: {
                instructions: generateEmailDto.instructions
            },
            organization_name: "Tech Solutions Ltd.",
            recipient_employee_name: "Jane Doe",
            recipient_employee_title: "Chief Operations Officer",
            recipient_company_name: "Global Manufacturing Inc.",
            product_service_description: "AI-powered analytics platform that helps improve manufacturing efficiency by providing actionable insights.",
            product_service: "AI Analytics Platform",
            pain_point: "Difficulty in optimizing manufacturing processes due to lack of real-time insights.",
            key_feature: "Real-time analytics and predictive maintenance capabilities.",
            proof_point: "Our solution has helped similar manufacturers reduce operational costs by up to 20%.",
            research: "The manufacturing sector is increasingly adopting AI to improve operational performance and reduce downtime.",
            approach: {
                tone: approch.tone,
                language: approch.language,
                formality: approch.formality,
                word_choice: approch.wordChoice
            },
        };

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
                campaignId:input.context.campaignId
            }
            const generatedMessage = await this.generatedMessageService.createGeneratedMessage(generateMessageDto);

            for(const followup of followups){
                const requestCreateFollowupDto:RequestCreateFollowupDto = {
                    generatedMessageId: generatedMessage.id,
                    body: this.convertPlainTextToHtml(followup.body),
                    subject: followup.subject,
                    order: followup.order
                }
                await this.followupService.saveFollowUp(requestCreateFollowupDto);
            }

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
