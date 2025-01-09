import { Repository } from "typeorm";
import { LinkedinContent, LinkedinContentStatus } from "../entities/linkedin-content.entity";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateLinkedinContentDto } from "../dto/create-linkedin-content.dto";

export class LinkedinContentRepository {
    constructor(
        @InjectRepository(LinkedinContent)
        private readonly repository: Repository<LinkedinContent>
    ) {}

    async createLinkedinContent(linkedinContent: CreateLinkedinContentDto): Promise<LinkedinContent> {
        const newLinkedinContent = this.repository.create(linkedinContent);
        return this.repository.save(newLinkedinContent);
    }

    async bulkCreateLinkedinContent(linkedinContent: CreateLinkedinContentDto[]): Promise<LinkedinContent[]> {
        const newLinkedinContent = this.repository.create(linkedinContent);
        return this.repository.save(newLinkedinContent);
    }

    async getPendingMessagesByCampaignIdAndLeadId(campaignId: number, leadId: number): Promise<LinkedinContent[]> {
        return this.repository.find({
            where: {
                organizationLead: {
                    campaignId,
                    leadId
                },
                isDiscarded: false,
                status: LinkedinContentStatus.PENDING
            },
            select: ["id", "body", "subject", "order", "type"]
        });
    }
 
    async discardMessagesByOrganizationLeadId(organizationLeadId: number): Promise<void> {
        await this.repository.update({ organizationLeadId }, { isDiscarded: true });
    }
}