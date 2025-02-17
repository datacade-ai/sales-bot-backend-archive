import { Injectable, NotFoundException } from '@nestjs/common';
import { ContentRepository } from './repository/content.repository';
import { CreateContentDto } from './dto/create-content.dto';
import { ContentEntity, ContentStatus, ContentType } from './entities/content.entity';
import { CreateContentRequest } from './dto/create-content-request.dto';
import { UpdateResult } from 'typeorm';
import { PaginateQuery } from 'nestjs-paginate';
import { NotificationType } from 'src/common/enum/user-notification.enum';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { NotificationMessage } from 'src/common/enum/user-notification.enum';
import { LeadStatus } from '../lead-management/platform/enum/lead-status.enum';
import { UpdateOrganizationLeadDto } from '../lead-management/platform/dto/update-lead-dto';
import { CreateScheduleMessageV2Dto } from '../schedule-mail/dto/create-schedule.mail-v2.dto';
import { LinkedinActionType } from '../linkedin/entities/linkedin-actions.entity';
import { CreateLinkedinActionsDto } from '../linkedin/dto/create-linkedin-actions.dto';
import { UpdateContentDto } from './dto/update-content.dto';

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

        const newContents = contents.map((content) => {
            let body:string;
            
            if([ContentType.EMAIL,ContentType.FOLLOWUP].includes(content.type)){
                body = this.convertPlainTextToHtml(content.body);
            } else {
                body = content.body;
            }
            
            const newContent:CreateContentDto = {
                body,
                subject: content.subject,
                type: content.type,
                order: content.order,
                organizationLeadId,
                baseColumn:{userOrganizationId: context.userOrganizationId}
            }
            return newContent;
        })

        
        if(pendingContents.length > 0){
            await this.contentRepository.updateStatusByWhere({organizationLeadId,status: ContentStatus.PENDING}, ContentStatus.DISCARDED);
        }
        
        await this.contentRepository.createBulkContent(newContents);
        
        await this.miscallaneousAfterContentCreation(organizationLeadId);
        return 
    }

    convertPlainTextToHtml(text: string): string {
        const paragraphs = text.split('\n\n');
        const htmlParagraphs = paragraphs.map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`);
        return htmlParagraphs.join('');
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

    @OnEvent(Events.CHANGE_CONTENT_TO_IN_WORKFLOW)
    async changeAllContentToInWorkflowByOrganizationLeadId(organizationLeadId: number): Promise<UpdateResult>{
        return this.contentRepository.updateStatusByWhere({organizationLeadId,status: ContentStatus.PENDING}, ContentStatus.IN_WORKFLOW);
    }

    @OnEvent(Events.MARK_AS_SENT)
    async markAsSentById(contentId:number){
        return this.contentRepository.updateStatusByWhere({id:contentId},ContentStatus.SENT)
    }

    async getPendingContentByOrganizationLeadId(organizationLeadId: number): Promise<ContentEntity[]>{
        return this.contentRepository.getPendingContentByOrganizationLeadId(organizationLeadId);
    }

    async getPendingContentByUserOrganizationIds(userOrganizationIds: number[],query:PaginateQuery & { campaignId: number }){
        return this.contentRepository.getContentByUserOrganizationIds(userOrganizationIds,query);
    }

    @OnEvent(Events.CREATE_LINKEDIN_MESSAGE)
    async linkedinContentHandler(inputs:CreateScheduleMessageV2Dto){
        const {contentId, organizationLeadId} = inputs;
        const content = await this.contentRepository.getById(contentId);
        const newAction:CreateLinkedinActionsDto = {
            organizationLeadId,
            actionType: this.getContentType(content.type),
            actionContentId: content.id,
            campaignId: content.organizationLead.campaignId
        }
        this.eventEmitter.emit(Events.CREATE_LINKEDIN_ACTION, newAction);
        return newAction
    }

    getContentType(contentType: ContentType): LinkedinActionType {
        if([
            ContentType.LINKEDIN_FOLLOWUP, 
            ContentType.LINKEDIN_MESSAGE
        ].includes(contentType)){
            return LinkedinActionType.MESSAGE;
        }
        return LinkedinActionType.CONNECT;
    }

    async getLeadInfoForRewriteEmail(organizationLeadId: number){
        return this.contentRepository.getLeadInfoForRewriteEmail(organizationLeadId);
    }

    async updateContent(updateContentDto: UpdateContentDto){
        const currentContent = await this.contentRepository.getPendingById(updateContentDto.contentId);
        if(!currentContent){
            throw new NotFoundException("Content not found");
        }
        
        const newContentEntity:CreateContentDto = {
            subject: updateContentDto.subject ? updateContentDto.subject : currentContent.subject,
            body: updateContentDto.body ? updateContentDto.body : currentContent.body,
            type: currentContent.type,
            organizationLeadId: currentContent.organizationLeadId,
            baseColumn: {userOrganizationId: currentContent.baseColumn.userOrganizationId},
            order: currentContent.order
        }

        if (currentContent.type === ContentType.EMAIL && updateContentDto.subject){
            await this.contentRepository.updateContent({
                organizationLeadId: currentContent.organizationLeadId, 
                type: ContentType.FOLLOWUP,
                status: ContentStatus.PENDING
            }, 
            {
                subject: updateContentDto.subject
            });
        }

        await this.contentRepository.createContent(newContentEntity);
        await this.contentRepository.updateStatusByWhere({id:currentContent.id}, ContentStatus.DISCARDED);

        return {
            message: "Content updated successfully"
        }
    }

    async createManualLinkedinMessage(organizationLeadId: number, message: string){
        const newContent:CreateContentDto = {
            organizationLeadId,
            subject:"",
            body: message,
            type: ContentType.LINKEDIN_MANUAL_MESSAGE,
            order: 0,
            status: ContentStatus.IN_WORKFLOW
        }
        return this.contentRepository.createContent(newContent);
    }
}
