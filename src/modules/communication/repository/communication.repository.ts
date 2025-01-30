import { Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { CommunicationEntity } from '../entity/communication.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { ContentType } from 'src/modules/content/entities/content.entity';
@Injectable()
export class CommunicationRepository {
    constructor(
       @InjectRepository(CommunicationEntity)
       private communicationRepository: Repository<CommunicationEntity>
    ) {}

    async createCommunication(communicationData: Partial<CommunicationEntity>): Promise<CommunicationEntity> {
        const communication = this.communicationRepository.create(communicationData);
        return this.communicationRepository.save(communication)
            .catch(error => {
                throw new BadRequestException(error.message)
            });
    }

    async findCommunicationsByLeadId(organizationLeadId: number): Promise<CommunicationEntity[]> {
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

    async findCommunicationByMessageId(messageId: string): Promise<CommunicationEntity> {
        return this.communicationRepository
            .createQueryBuilder('communication')
            .where("communication.metadata->>'messageId' = :messageId", { messageId })
            .getOne()
            .catch(error => {
                throw new BadRequestException(error.message)
            });
    }

    async findCommunicationsByThreadId(threadId: string): Promise<CommunicationEntity> {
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
    ): Promise<CommunicationEntity> {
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

    async findEmailCommunicationByOrganizationLeadId(organizationLeadId: number): Promise<CommunicationEntity> {
        return this.communicationRepository.findOne({
            where:{
                organizationLeadId,
                type: ContentType.EMAIL,
                isIncoming: false
            },
            order: {
                createdAt: 'DESC'
            }
        }).catch(error => {
            throw new BadRequestException(error.message);
        });
    }

    async findCommunicationsByOrganizationLeadIdAndUserOrganizationPermissions(
        organizationLeadId: number, 
        userOrganizationPermissions: number[]): Promise<CommunicationEntity[]> {

        return this.communicationRepository.find({
            where: { 
                organizationLeadId, 
                organizationLead:{
                    userOrganizationId: In(userOrganizationPermissions)
                }
            },
            relations: {
                mailbox: true,
                linkedinAccount: true
            },
            order: { createdAt: 'DESC' }
        })
        .catch(error => {
            throw new BadRequestException(error.message);
        });
    }

    async getCommunicationSkeleton(organizationLeadIds: number[]){
        return this.communicationRepository.find({
            where: { organizationLeadId: In(organizationLeadIds) },
            select:{
                id: true,
                isIncoming: true,
                type: true,
                createdAt: true,
                organizationLeadId: true
            }
        })
    }
}
