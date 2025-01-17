import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { LinkedinConnections } from "../entities/linkedin-connection.entity";
import { CreateLinkedinConnectionDto } from "../dto/create-linkedin-connection.dto";

@Injectable()
export class LinkedinConnectionsRepository {
    constructor(
        @InjectRepository(LinkedinConnections) 
        private readonly linkedinConnectionsRepository: Repository<LinkedinConnections>
    ) {}

    async createLinkedinConnection(data: CreateLinkedinConnectionDto): Promise<LinkedinConnections> {
        const linkedinConnection = this.linkedinConnectionsRepository.create(data);
        return this.linkedinConnectionsRepository.save(linkedinConnection);
    }

    async updateLinkedinConnection(id:number, data: Partial<LinkedinConnections>) {
        await this.linkedinConnectionsRepository.update({ id }, data);
    }

    async findLinkedinConnectionByOrganizationLeadId(organizationLeadId: number,linkedinAccountId: number , campaignId: number ): Promise<LinkedinConnections> {
        return this.linkedinConnectionsRepository.findOne({where: {organizationLeadId, linkedinAccountId, campaignId}});
    }

    async findLinkedinConnectionByLeadId(leadId: number,linkedinAccountId: number): Promise<LinkedinConnections> {
        return this.linkedinConnectionsRepository.findOne({where: {organizationLead: {leadId:leadId}, linkedinAccountId}});
    }

    async getConnectionsByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinConnections[]> {
        return this.linkedinConnectionsRepository.find({
            where: {
                organizationLeadId
            },
            relations: {
                organizationLead: {
                    lead: true
                }
            },
            select: {
                id: true,
                content: true,
                organizationLead: {
                    lead: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                    }
                },
                status: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }
}