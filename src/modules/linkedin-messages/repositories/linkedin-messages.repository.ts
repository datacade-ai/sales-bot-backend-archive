import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { LinkedinMessages } from "../entities/linkedin-messages.entity";
import { CreateLinkedinMessageDto } from "../dto/create-linkedin-message.dto";

@Injectable()
export class LinkedinMessagesRepository {
    constructor(
        @InjectRepository(LinkedinMessages) 
        private readonly linkedinMessagesRepository: Repository<LinkedinMessages>
    ) {}

    async createLinkedinMessage(linkedinMessage: CreateLinkedinMessageDto): Promise<LinkedinMessages> {
        const newLinkedinMessage = this.linkedinMessagesRepository.create(linkedinMessage);
        return this.linkedinMessagesRepository.save(newLinkedinMessage);
    }

    async getMessagesByOrganizationLeadId(organizationLeadId: number): Promise<LinkedinMessages[]> {
        return this.linkedinMessagesRepository.find({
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
                organizationLead: {
                    lead: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        linkedinURL: true
                    }
                },
                content: true,
                createdAt: true,
                updatedAt: true
            }
        });
    }
}