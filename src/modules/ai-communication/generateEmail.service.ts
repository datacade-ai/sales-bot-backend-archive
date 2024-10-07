import { forwardRef, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Approch } from "./entities/approch.entity";
import { GenerateEmailDto } from "./dto/generate-email.dto";
import { ConfigService } from "@nestjs/config";
import axios from "axios";
import { CampaignsV2Service } from "../campaign-v2/campaignsv2.service";

@Injectable()
export class GenerateEmailService {
    url: URL;
    constructor(
        private configService: ConfigService,

        @InjectRepository(Approch)
        private readonly approchRepository: Repository<Approch>,

        @Inject(forwardRef(()=>CampaignsV2Service))
        private readonly campaignV2Service: CampaignsV2Service
    ) {
        this.url = new URL(configService.get('BASE_URL_APOLO'))
    }

    async generateEmail(generateEmailDto: GenerateEmailDto) {
        const approch = await this.approchRepository.findOne({where: {name: generateEmailDto.name}})

        if (generateEmailDto.save_checkpoint === true && generateEmailDto.campaignId) {
            await this.campaignV2Service.saveCampaignApproach(generateEmailDto.campaignId, approch.id, generateEmailDto.instruction)
            return {message: "Campaign approach saved successfully"}
        }

        const sampleInput = {
            context: {
                instructions: [
                    generateEmailDto.instruction
                ]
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

        const response = await axios.post(this.url.href + 'v2/create_email_writing_context', sampleInput);
        return {content: response.data.content};
    }

    async getApproaches() {
        const approaches = await this.approchRepository.find({select: ['id', 'name', 'tone', 'language', 'formality', 'wordChoice']});
        return approaches;
    }
}
