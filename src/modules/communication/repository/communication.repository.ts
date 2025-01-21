import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Communication } from '../entity/communication.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
@Injectable()
export class CommunicationRepository {
    constructor(
       @InjectRepository(Communication)
       private communicationRepository: Repository<Communication>
    ) {}

    async createCommunication(communicationData: Partial<Communication>): Promise<Communication> {
        const communication = this.communicationRepository.create(communicationData);
        return this.communicationRepository.save(communication)
            .catch(error => {
                throw new BadRequestException(error.message)
            });
    }

    async findCommunicationsByLeadId(organizationLeadId: number): Promise<Communication[]> {
        return this.communicationRepository.find({
            where: { organizationLeadId },
            relations: ['organizationLead', 'mailbox', 'linkedinAccount'],
            order: { createdAt: 'DESC' }
        })
        .catch(error => {
            throw new BadRequestException(error.message)
        });
    }

    async deleteCommunication(id: number): Promise<void> {
        await this.communicationRepository.delete(id)
        .catch(error => {
            throw new BadRequestException(error.message)
        });
    }

    async findCommunicationByMessageId(messageId: string): Promise<Communication> {
        return this.communicationRepository
            .createQueryBuilder('communication')
            .where("communication.metadata->>'messageId' = :messageId", { messageId })
            .getOne()
            .catch(error => {
                throw new BadRequestException(error.message)
            });
    }

    async findCommunicationsByThreadId(threadId: string): Promise<Communication> {
        return this.communicationRepository
            .createQueryBuilder('communication')
            .where("communication.metadata->>'threadId' = :threadId", { threadId })
            .orderBy('communication.createdAt', 'DESC')
            .getOne()
            .catch(error => {
                throw new BadRequestException(error.message)
            });
    }

    async findCommunicationsBySenderAndRecipient(
        senderEmail: string,
        recipientEmail: string
    ): Promise<Communication> {
        return this.communicationRepository
            .createQueryBuilder('communication')
            .leftJoinAndSelect('communication.mailbox', 'mailbox')
            .leftJoinAndSelect('communication.organizationLead', 'organizationLead')
            .leftJoinAndSelect('organizationLead.lead', 'lead')
            .where('mailbox.email = :recipientEmail', { recipientEmail })
            .andWhere('lead.email = :senderEmail', { senderEmail })
            .orderBy('communication.createdAt', 'DESC')
            .getOne()
            .catch(error => {
                throw new BadRequestException(error.message);
            });
    }
}
