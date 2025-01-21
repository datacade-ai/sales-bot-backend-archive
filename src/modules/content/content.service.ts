import { Injectable } from '@nestjs/common';
import { ContentRepository } from './repository/content.repository';
import { CreateContentDto } from './dto/create-content.dto';
import { ContentEntity, ContentStatus, ContentType } from './entities/content.entity';
import { CreateContentRequest } from './dto/create-content-request.dto';
import { UpdateResult } from 'typeorm';
import { PaginateQuery } from 'nestjs-paginate';

@Injectable()
export class ContentService {
    constructor(private readonly contentRepository: ContentRepository){}

    async createBulkContent(content: CreateContentRequest): Promise<ContentEntity[]>{
        const {contents, context} = content;
        const {organizationLeadId} = context;

        const pendingContents = await this.contentRepository.getPendingContentByOrganizationLeadId(organizationLeadId);

        if(pendingContents.length > 0){
            await this.contentRepository.updateStatusByWhere({organizationLeadId,status: ContentStatus.PENDING}, ContentStatus.DISCARDED);
        }

        const newContents = contents.map((content) => {
            const newContent:CreateContentDto = {
                body: content.body,
                subject: content.subject,
                type: content.type,
                order: content.order,
                organizationLeadId,
                baseColumn:{userOrganizationId: context.userOrganizationId}
            }
            return newContent;
        })
        return this.contentRepository.createBulkContent(newContents);
    }

    async getInWorkflowContentByOrganizationLeadIdAndType(organizationLeadId: number, type: ContentType): Promise<ContentEntity[]>{
        return this.contentRepository.getInWorkflowContentByOrganizationLeadIdAndType(organizationLeadId, type);
    }

    async changeAllContentToInWorkflowByOrganizationLeadId(organizationLeadId: number): Promise<UpdateResult>{
        return this.contentRepository.updateStatusByWhere({organizationLeadId}, ContentStatus.IN_WORKFLOW);
    }

    async getPendingContentByOrganizationLeadId(organizationLeadId: number): Promise<ContentEntity[]>{
        return this.contentRepository.getPendingContentByOrganizationLeadId(organizationLeadId);
    }

    async getPendingContentByUserOrganizationIds(userOrganizationIds: number[],query:PaginateQuery){
        return this.contentRepository.getContentByUserOrganizationIds(userOrganizationIds,query);
    }
}
