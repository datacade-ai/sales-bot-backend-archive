import { Injectable } from "@nestjs/common";
import { LinkedinContentRepository } from "./repositories/linkedin-content.repository";
import { CreateLinkedinContentDto } from "./dto/create-linkedin-content.dto";
import { LinkedinContent } from "./entities/linkedin-content.entity";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";

@Injectable()
export class LinkedinContentService {
    constructor(private readonly linkedinContentRepository: LinkedinContentRepository) {}

    async createLinkedinContent(linkedinContent: CreateLinkedinContentDto): Promise<LinkedinContent> {
        return this.linkedinContentRepository.createLinkedinContent(linkedinContent);
    }

    async bulkCreateLinkedinContent(linkedinContent: CreateLinkedinContentDto[]): Promise<LinkedinContent[]> {
        return this.linkedinContentRepository.bulkCreateLinkedinContent(linkedinContent);
    }

    async getPendingMessagesByCampaignIdAndLeadId(campaignId: number, leadId: number): Promise<LinkedinContent[]> {
        return this.linkedinContentRepository.getPendingMessagesByCampaignIdAndLeadId(campaignId, leadId);
    }

    async createLinkedinContentViaQueryRunner(queryRunner: CustomQueryRunner, linkedinContents: CreateLinkedinContentDto[]): Promise<LinkedinContent[]> {
        return queryRunner.createMany<LinkedinContent>(LinkedinContent, linkedinContents);
    }

    async discardMessagesByOrganizationLeadId(organizationLeadId: number): Promise<void> {
        return this.linkedinContentRepository.discardMessagesByOrganizationLeadId(organizationLeadId);
    }
}

