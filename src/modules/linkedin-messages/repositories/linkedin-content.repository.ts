import { In, Repository } from "typeorm";
import { LinkedinContent, LinkedinContentStatus, LinkedinTypes } from "../entities/linkedin-content.entity";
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

    async getMessageByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinContent[]> {
        return this.repository.find({
            where: {
                organizationLeadId, 
                type: In([LinkedinTypes.LINKEDIN_MESSAGE, LinkedinTypes.LINKEDIN_FOLLOWUP]),
                isDiscarded: false,
                status: LinkedinContentStatus.PENDING
            },
            order:{
                order: "ASC"
            },
            take: 1,
            relations: {
                organizationLead: {
                    campaign: true,
                    lead: true
                }
            }
        });
    }

    async getConnectionMessageByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinContent> {
        return this.repository.findOne({
            where: {
                organizationLeadId,
                type: LinkedinTypes.LINKEDIN_CONNECTION_MESSAGE,
                status: LinkedinContentStatus.PENDING
            },
            order:{
                order: "ASC"
            },
            relations: {
                organizationLead: {
                    campaign: true,
                    lead: true
                }
            }
        });
    }
}