import { Injectable } from '@nestjs/common';
import { ContentRepository } from './repository/content.repository';
import { CreateContentDto } from './dto/create-content.dto';
import { ContentEntity, ContentStatus, ContentType } from './entities/content.entity';
import { CreateContentRequest } from './dto/create-content-request.dto';
import { UpdateResult } from 'typeorm';
import { PaginateQuery } from 'nestjs-paginate';
import { NotificationType } from 'src/common/enum/user-notification.enum';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { NotificationMessage } from 'src/common/enum/user-notification.enum';
import { LeadStatus } from '../lead-management/enum/lead-status.enum';
import { UpdateOrganizationLeadDto } from '../lead-management/dto/update-lead-dto';

@Injectable()
export class ContentService {
    constructor(
        private readonly contentRepository: ContentRepository,
        private readonly eventEmitter: EventEmitter2
    ){}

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
        await this.contentRepository.createBulkContent(newContents);
        await this.miscallaneousAfterContentCreation(organizationLeadId);
        return 
    }

    async miscallaneousAfterContentCreation(organizationLeadId: number){
        const organizationLead = await this.contentRepository.getOrganizationLeadByOrganizationLeadId(organizationLeadId);

        const updateOrganizationLeadDto:UpdateOrganizationLeadDto = {
            leadId: organizationLead.leadId,
            campaignId: organizationLead.campaignId,
            organizationLeadUpdate: {
                leadStatus: LeadStatus.EMAIL_GENERATED
            }
        }

        this.eventEmitter.emit(Events.UPDATE_ORGANIZATION_LEAD, updateOrganizationLeadDto )

        this.eventEmitter.emit(Events.NOTIFY_USER_FOR_LEAD_UPDATE, 
            { 
                campaignId: organizationLead.campaignId , 
                type: NotificationType.LEAD_EMAIL_GENERATED,
                message: NotificationMessage.LEAD_EMAIL_GENERATED,
                lead: organizationLead.lead,
                generatedMesssage: organizationLead.lead.email
        })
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
