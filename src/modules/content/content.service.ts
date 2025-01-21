import { Injectable } from '@nestjs/common';
import { ContentRepository } from './repository/content.repository';
import { CreateContentDto } from './dto/create-content.dto';
import { ContentEntity, ContentStatus } from './entities/content.entity';
import { CreateContentRequest } from './dto/create-content-request.dto';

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
                organizationLeadId
            }
            return newContent;
        })
        return this.contentRepository.createBulkContent(newContents);
    }
}
