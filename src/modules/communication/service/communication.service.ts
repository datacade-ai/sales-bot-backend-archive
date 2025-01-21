import { BadRequestException, Injectable } from '@nestjs/common';
import { CommunicationRepository } from '../repository/communication.repository';
import { CreateCommunicationDto, CreateIncomingEmailCommunicationDto, EmailMetadataDto, LinkedinMetadataDto } from '../dto/communication.dto';
import { OnEvent } from '@nestjs/event-emitter';
import { Events } from 'src/events/events.enum';
import { CommunicationEntity } from '../entity/communication.entity';
import { NodeType } from 'src/modules/workflow-management/dto/create-workflow.dto';
import { AiCommunicationsService } from 'src/modules/content/ai-communications.service';

@Injectable()
export class CommunicationService {
  constructor(
    private communicationRepository: CommunicationRepository,
    private aiCommunicationsService: AiCommunicationsService    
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

    const classificationType = await this.aiCommunicationsService.classifyEmail(communicationData.body);

    const communication: Partial<CommunicationEntity> = {
        organizationLeadId: communicationData.organizationLeadId,
        body: communicationData.body,
        type: communicationData.type,
        isIncoming: communicationData.isIncoming,
        metadata: communicationData.metadata,
        classificationType,
        subject: communicationData.subject,
    }

    if ([NodeType.EMAIL].includes(communicationData.type)) {
        const metadata = communicationData.metadata as EmailMetadataDto;
        communication.mailboxId = metadata.mailboxId;
    }

    if ([NodeType.LINKEDIN_CONNECTION, NodeType.LINKEDIN_MESSAGE, NodeType.LINKEDIN_CONNECTION_WITH_MESSAGE, NodeType.LINKEDIN_INMAIL].includes(communicationData.type)) {
        const metadata = communicationData.metadata as LinkedinMetadataDto;
        communication.linkedinAccountId = metadata.linkedinAccountId;
    }

    console.log("communication",communication)
 
    await this.communicationRepository.createCommunication(communication);
  }

  @OnEvent(Events.CREATE_INCOMING_EMAIL_COMMUNICATION)
  async createIncomingEmailCommunication(communicationData: CreateIncomingEmailCommunicationDto) {
    const { metadata, incomingMailFrom, incomingMailTo } = communicationData;
    
    await this.communicationCreationValidation(metadata.messageId);

    const relevantEmailData = await this.findRelevantEmailData(metadata.threadId, incomingMailFrom, incomingMailTo);
    
    const communication = await this.prepareCommunicationData(communicationData, relevantEmailData);
    
    await this.communicationRepository.createCommunication(communication);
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
    const classificationType = await this.aiCommunicationsService.classifyEmail(communicationData.body);

    return {
      organizationLeadId: relevantEmailData.organizationLeadId,
      body: communicationData.body,
      type: communicationData.type,
      isIncoming: communicationData.isIncoming,
      metadata: communicationData.metadata,
      classificationType,
      subject: communicationData.subject,
      mailboxId: relevantEmailData.mailboxId,
    };
  }
}
