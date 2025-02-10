import { Injectable } from '@nestjs/common';
import { In, Repository } from 'typeorm';
import { CommunicationEntity } from '../entity/communication.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { ContentType } from 'src/modules/content/entities/content.entity';
import {readFileSync} from 'fs';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import { PaginationDto } from '../dto/pagination.dto';

@Injectable()
export class CommunicationRepository {
    constructor(
       @InjectRepository(CommunicationEntity)
       private communicationRepository: Repository<CommunicationEntity>,
       private dataSource: DataSource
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

    async findCommunicationsByThreadIdAndUserOrganizationIds(threadId: string,userOrganizationIds:number[]): Promise<CommunicationEntity> {
        return this.communicationRepository
            .createQueryBuilder('communication')
            .select([
                'communication.mailboxId',
                'communication.subject',
                'lead.email',
                'lead.id',
                'organizationLead.id'
            ])
            .innerJoin('communication.organizationLead', 'organizationLead')
            .innerJoin('organizationLead.lead', 'lead')
            .where("communication.metadata->>'threadId' = :threadId", { threadId })
            .andWhere('organizationLead.userOrganizationId IN (:...userOrganizationIds)', { userOrganizationIds })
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

    async getInboxCommunicationsByUserOrganizationIds(userOrganizationIds: number[], query: PaginationDto) {
        const mainPath = resolve(__dirname, '../../../../src/queries/inbox.sql');
        const countPath = resolve(__dirname, '../../../../src/queries/inbox.count.sql');

        const queryString = readFileSync(mainPath, 'utf8');
        const countQueryString = readFileSync(countPath, 'utf8');

        const userOrganizationIdsList = userOrganizationIds.map(id => `'${id}'`).join(', ');
        
        let sqlQuery = queryString.replace(':userOrganizationIds', `${userOrganizationIdsList}`);
        let countQuery = countQueryString.replace(':userOrganizationIds', `${userOrganizationIdsList}`);

        if (query.classifications) {
            sqlQuery = sqlQuery + `and max("classificationType") in (${query.classifications.split(',').map(classification => `${classification}`).join(', ')})\n`;
            countQuery = countQuery + `and "classificationType" in (${query.classifications.split(',').map(classification => `${classification}`).join(', ')})\n`;
        }

        if (query.fromDate) {
            const fromDate = new Date(query.fromDate).toISOString();
            sqlQuery = sqlQuery + `and max("lastContactedAt") >= '${fromDate}'\n`;
            countQuery = countQuery + `and "lastContactedAt" >= '${fromDate}'\n`;
        }

        if (query.toDate) {
            const toDate = new Date(query.toDate).toISOString();
            sqlQuery = sqlQuery + `and max("lastContactedAt") <= '${toDate}'\n`;
            countQuery = countQuery + `and "lastContactedAt" <= '${toDate}'\n`;
        }

        if (query.isLinkedin !== undefined) {
            sqlQuery = sqlQuery + `and bool_or("hasLinkedin") = ${query.isLinkedin}\n`;
            countQuery = countQuery + `and "hasLinkedin" = ${query.isLinkedin}\n`;
        }

        if (query.isEmail !== undefined) {
            sqlQuery = sqlQuery + `and bool_or("hasEmail") = ${query.isEmail}\n`;
            countQuery = countQuery + `and "hasEmail" = ${query.isEmail}\n`;
        }

        if (query.isEngaged !== undefined) {
            sqlQuery = sqlQuery + `and bool_or("isEngaged") = ${query.isEngaged}\n`;
            countQuery = countQuery + `and "isEngaged" = ${query.isEngaged}\n`;
        }

        if (query.search) {
            let first=true
            const words = query.search.split(' ').map(word => `'%${word}%'`);
            for (const word of words) {
                sqlQuery = sqlQuery + `${first ? 'and' : 'or'} string_agg("body",' ') || ' ' || max("name") ilike ${word}\n`;
                countQuery = countQuery + `${first ? 'and' : 'or'} "body" || ' ' || "name" ilike ${word}\n`;
                first=false
            }
        }

        if (query.isConnected !== undefined) {
            sqlQuery = sqlQuery + `and bool_or("isConnected") = ${query.isConnected}\n`;
            countQuery = countQuery + `and "isConnected" = ${query.isConnected}\n`;
        }

        const orderBy = parseInt( query.orderBy ) === 1 ? 'asc' : 'desc';

        sqlQuery = sqlQuery + `order by max("lastContactedAt") ${orderBy}\n`;
        sqlQuery = sqlQuery + `limit ${query.limit} offset ${(query.page - 1) * query.limit}`;

        const result = await this.dataSource.query(sqlQuery);
        const countResult = await this.dataSource.query(countQuery);

        const structuredResult = result.map(item => ({
            organizationLeadId: item.organizationLeadId,
            type: item.type,
            classificationType: item.classificationType,
            photoURL: item.photoURL,
            name: item.name,
            lastContactedAt: item.lastContactedAt,
            hasLinkedin: item.hasLinkedin,
            hasEmail: item.hasEmail,
            isEngaged: item.isEngaged,
            contentSnippet: item.contentSnippet,
            from: item.from,
            toLinkedin: item.toLinkedin,
            toEmail: item.toEmail,
            communicationCount: item.communicationCount
        }));

        return {
            communications: structuredResult,
            stats: countResult[0]
        }
    }
}
