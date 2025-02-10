import { BadRequestException, Injectable } from '@nestjs/common';
import { CommunicationRepository } from '../repository/communication.repository';
import { CreateCommunicationDto, CreateIncomingEmailCommunicationDto, EmailMetadataDto, LinkedinMetadataDto } from '../dto/communication.dto';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { CommunicationEntity } from '../entity/communication.entity';
import { ContentType } from "src/modules/content/entities/content.entity";
import { AiCommunicationsService } from 'src/modules/content/ai-communications.service';
import { ClassificationType } from 'src/modules/content/enums/classfication-type.enum';
import { CommonUtils } from 'src/utils/common-utils';
import { BOUNCED_EMAIL, BOUNCED_EMAIL_SENDER } from 'src/common/constants';
import { CommunicationGetDto } from '../dto/communication-get.dto';
import { PaginationDto } from '../dto/pagination.dto';

@Injectable()
export class CommunicationService {
  constructor(
    private communicationRepository: CommunicationRepository,
    private aiCommunicationsService: AiCommunicationsService,
    private eventEmitter: EventEmitter2
  ) {}

  private async communicationCreationValidation(messageId: string) {
    const existingCommunication = await this.communicationRepository.findCommunicationByMessageId(messageId);
    if(existingCommunication){
      throw new BadRequestException(`Communication already exists with messageId: ${messageId}`);
    }
  }

  @OnEvent(Events.CREATE_COMMUNICATION)
  async createCommunication(communicationData: CreateCommunicationDto) {
    await this.communicationCreationValidation(communicationData.metadata.messageId);

    const classificationType = communicationData.isIncoming ? await this.aiCommunicationsService.classifyEmail(communicationData.body) : ClassificationType.NO_RESPONSE;

    const communication: Partial<CommunicationEntity> = {
        organizationLeadId: communicationData.organizationLeadId,
        body: communicationData.body,
        type: communicationData.type,
        isIncoming: communicationData.isIncoming,
        metadata: communicationData.metadata,
        classificationType,
        subject: communicationData.subject,
    }

    if ([ContentType.EMAIL].includes(communicationData.type)) {
        const metadata = communicationData.metadata as EmailMetadataDto;
        communication.mailboxId = metadata.mailboxId;
    }

    if ([ContentType.LINKEDIN_CONNECTION_MESSAGE, ContentType.LINKEDIN_MESSAGE, ContentType.LINKEDIN_CONNECTION_MESSAGE].includes(communicationData.type)) {
        const metadata = communicationData.metadata as LinkedinMetadataDto;
        communication.linkedinAccountId = metadata.linkedinAccountId;
    }

    await this.communicationRepository.createCommunication(communication);
    this.updateLastContactedAtForOrganizationLead(communicationData.organizationLeadId, communicationData.isIncoming);

    if (!communicationData.isIncoming) {
      return;
    }

    if (communicationData.type === ContentType.LINKEDIN_CONNECTION_MESSAGE) {
      this.eventEmitter.emit(Events.UPDATE_CONNECTION_ACCEPTED_COUNT, communicationData.organizationLeadId);
      return;
    }

    if ([ ContentType.EMAIL, ContentType.LINKEDIN_MESSAGE, ContentType.FOLLOWUP, ContentType.LINKEDIN_FOLLOWUP ].includes(communicationData.type)) {

      this.eventEmitter.emit(Events.TERMINATE_WORKFLOW, communicationData.organizationLeadId);
      this.eventEmitter.emit(
        communicationData.type === ContentType.EMAIL 
          ? Events.UPDATE_EMAIL_REPLY_COUNT 
          : Events.UPDATE_LINKEDIN_REPLY_COUNT,
        communicationData.organizationLeadId
      );
      this.eventEmitter.emit(Events.RECIEVED_NOTIFICATION, communicationData.organizationLeadId);
    }
  }

  @OnEvent(Events.CREATE_INCOMING_EMAIL_COMMUNICATION)
  async createIncomingEmailCommunication(communicationData: CreateIncomingEmailCommunicationDto) {
    const { metadata, incomingMailFrom, incomingMailTo } = communicationData;
    
    await this.communicationCreationValidation(metadata.messageId);

    const relevantEmailData = await this.findRelevantEmailData(metadata.threadId, incomingMailFrom, incomingMailTo);
    
    const communication = await this.prepareCommunicationData(communicationData, relevantEmailData);
    
    await this.communicationRepository.createCommunication(communication);

    this.updateLastContactedAtForOrganizationLead(communication.organizationLeadId, communicationData.isIncoming);
    this.eventEmitter.emit(Events.TERMINATE_WORKFLOW, communication.organizationLeadId);
    this.eventEmitter.emit(Events.UPDATE_EMAIL_REPLY_COUNT, communication.organizationLeadId);
    this.eventEmitter.emit(Events.RECIEVED_NOTIFICATION, communication.organizationLeadId);
  }

  private async findRelevantEmailData(threadId: string, sender: string, recipient: string): Promise<CommunicationEntity> {
    let relevantEmail = await this.communicationRepository.findCommunicationsByThreadId(threadId);

    if (!relevantEmail) {
      relevantEmail = await this.communicationRepository.findCommunicationsBySenderAndRecipient(sender, recipient);
    }

    if (!relevantEmail) {
      throw new BadRequestException(`No relevant email data found for sender: ${sender} and recipient: ${recipient}`);
    }

    return relevantEmail;
  }

  private async prepareCommunicationData(
    communicationData: CreateIncomingEmailCommunicationDto,
    relevantEmailData: CommunicationEntity
  ): Promise<Partial<CommunicationEntity>> {
    const {incomingMailFrom , body, subject, isIncoming, metadata ,type } = communicationData
    let classificationType: ClassificationType
    let bodyInString: string
            
    if( incomingMailFrom === BOUNCED_EMAIL_SENDER ){
        classificationType = ClassificationType.BOUNCED;
        bodyInString = Buffer.from(BOUNCED_EMAIL).toString('base64');
    } else {
        bodyInString = CommonUtils.decodeEmailBody(body);
        classificationType =  await this.aiCommunicationsService.classifyEmail(bodyInString);
    }

    return {
      organizationLeadId: relevantEmailData.organizationLeadId,
      body: bodyInString,
      type,
      isIncoming,
      metadata,
      classificationType,
      subject,
      mailboxId: relevantEmailData.mailboxId,
    };
  }

  async getThreadIdByOrganizationLeadId(organizationLeadId: number): Promise<{threadId:string,mailboxId:number}> {
    const communication = await this.communicationRepository.findEmailCommunicationByOrganizationLeadId(organizationLeadId);
    if( !communication ){
      return null;
    }

    return {
      threadId: communication.metadata.threadId,
      mailboxId: communication.mailboxId
    };
  }

  async updateLastContactedAtForOrganizationLead(organizationLeadId: number, isIncoming: boolean ) {
    this.eventEmitter.emit(Events.LEAD_COMMUNICATED, {
      organizationLeadId,
      ...( isIncoming && { isRead:false })
    })
  }

  async getOrganizationLeadCommunications(
    organizationLeadId: number,
     userOrganizationPermissions: number[]): Promise<CommunicationGetDto[]> {
    const communications = await this.communicationRepository.findCommunicationsByOrganizationLeadIdAndUserOrganizationPermissions(organizationLeadId, userOrganizationPermissions);
    return communications.map(communication => ({
        isIncoming: communication.isIncoming,
        type: communication.type,
        body: communication.body,
        subject: communication.subject,
        classificationType: communication.classificationType,
        mailbox: communication.mailbox?.email,
        linkedInAccountName: communication.linkedinAccount?.name,
        createdAt: communication.createdAt,
        metadata: communication.metadata
    }));
  }

  async getCommunicationSkeleton(organizationLeadIds: number[]){
    return this.communicationRepository.getCommunicationSkeleton(organizationLeadIds);
  }

  async getInboxCommunicationsByUserOrganizationIds(userOrganizationIds:number[],query:PaginationDto){
    return this.communicationRepository.getInboxCommunicationsByUserOrganizationIds(userOrganizationIds,query);
  }

  async getCommunicationByThreadId(userOrganizationIds:number[],threadId:string){
    return this.communicationRepository.findCommunicationsByThreadIdAndUserOrganizationIds(threadId,userOrganizationIds);
  }
}
