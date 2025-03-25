import { BadRequestException, Inject, Injectable, Logger } from "@nestjs/common";
import { FindOptionsWhere, Repository } from "typeorm";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";
import { NotificationMessage, NotificationType } from "src/common/enum/user-notification.enum";
import { EventEmitter2, OnEvent } from "@nestjs/event-emitter";
import { InjectRepository } from "@nestjs/typeorm";
import { CampaignsV2Service } from "src/modules/campaign-v2/campaignsv2.service";
import { NotificationEvent, NotificationChannel } from "src/modules/events/dto/notification-interface";
import { OrganizationService } from "src/modules/organization/organization.service";
import { BaseHistoryDto } from "../dto/baseHistory.dto";
import { EventLeadHistoryDtoV2 } from "../dto/event-lead-dto-v2";
import { EventLeadHistoryDto } from "../dto/event-lead-employment-history.dto";
import { CreateLeadCommunicationDto } from "../dto/lead-communication.dto";
import { EmployeeHistoryCreationDto } from "../dto/lead-transaction/employee-history-creation.dto";
import { OrganizationLeadDto } from "../dto/organization-lead.dto";
import { LeadStatus } from "../enum/lead-status.enum";
import { Events } from "src/events/events.enum";
import { LeadCommunication } from "../entities/leadCommunication.entity";
import { LeadContactHistory } from "../entities/leadContactHistory.entity";
import { LeadEmploymentHistory } from "../entities/leadEmploymentHistory.entity";
import { Lead } from "../entities/leads.entity";
import { OrganizationLead } from "../entities/organizationLeads.entity";
import { EmailReplyParams } from "src/modules/mail/send-grid/dtos/reply.dto";


@Injectable()
export class LeadListenerService {

  logger = new Logger(LeadListenerService.name)

  constructor(
    @Inject(OrganizationService)
    private readonly organizationRepository: OrganizationService,

    @InjectRepository(LeadCommunication)
    private readonly leadCommunicationRepository: Repository<LeadCommunication>,

    @InjectRepository(OrganizationLead)
    private readonly organizationLeadRepository: Repository<OrganizationLead>,
    
    private readonly eventEmitter: EventEmitter2,

    private readonly campaignsV2Service: CampaignsV2Service
  ) {}

  async createLeadEmploymentHistory(data:EventLeadHistoryDto) {
    try {
      const leadEmploymentHistory:BaseHistoryDto = {
          lead:data.lead,
          history:data.response.recipient_employee_apollo.employment_history
      }
      return await data.queryRunner.updateOrCreate<LeadEmploymentHistory>(LeadEmploymentHistory,{lead:{id:data.lead.id}},leadEmploymentHistory)
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      if (error instanceof Error) {
        this.logger.error(error.message)
      } else {
        this.logger.error(error)
      }
      throw new BadRequestException("Error creating lead employment history",error instanceof Error ? error.message : String(error))
    } 
  }

  async REDACTED(queryRunner:CustomQueryRunner,lead:Lead,employmentHistory:EmployeeHistoryCreationDto[]) {
    try {
      const leadEmploymentHistory:BaseHistoryDto = {
          lead,
          history:employmentHistory
      }
      return await queryRunner.updateOrCreate<LeadEmploymentHistory>(LeadEmploymentHistory,{lead:{id:lead.id}},leadEmploymentHistory)
    } catch (error) {
      queryRunner.rollbackTransaction()
      if (error instanceof Error) {
        this.logger.error(error.message)
      } else {
        this.logger.error(error)
      }
      throw new BadRequestException("Error creating lead employment history",error instanceof Error ? error.message : String(error))
    } 
  }

  async createLeadEducationHistory(_data:EventLeadHistoryDto) {
  }

  async createLeadContactHistory(data:EventLeadHistoryDto) {
    try {
    const leadEmploymentHistory:BaseHistoryDto = {
          lead:data.lead,
          history:[
              data.response.recipient_employee_apollo.phone_numbers,
              {"email":data.response.recipient_employee_apollo.email},
          ]
      }
      return await data.queryRunner.updateOrCreate<LeadContactHistory>(LeadContactHistory,{lead:{id:data.lead.id}},leadEmploymentHistory)
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      if (error instanceof Error) {
        this.logger.error(error.message)
      } else {
        this.logger.error(error)
      }
      throw new BadRequestException(error instanceof Error ? error.message : String(error))
    } 
  }

  async createOrganizationLead(data:EventLeadHistoryDto ) {
    try {
      const organization = await this.organizationRepository.findOne(data.response.organization_id);
      const campaign = await this.campaignsV2Service.getCampaignById(data.response.campaign_id)
      const { baseColumn } = campaign
      const { userOrganizationId } = baseColumn

      const organizationLead:OrganizationLeadDto = {
          lead:data.lead,
          organization:organization,
          recipientCompany:data.recipientCompany,
          talkingPoints:data.response.research,
          campaignId:data.response.campaign_id,
          userOrganizationId,
          leadStatus:LeadStatus.RESEARCHING
      } 
      const where:FindOptionsWhere<OrganizationLead> = {
          leadId:data.lead.id,
          organizationId:organization.id,
          recipientCompanyId:data.recipientCompany.id,
          campaignId:campaign.id
      }

      const newOrganizationLead = await data.queryRunner.updateOrCreate<OrganizationLead>(OrganizationLead,where,organizationLead)

      return newOrganizationLead
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      if (error instanceof Error) {
        this.logger.error(error.message)
      } else {
        this.logger.error(error)
      }
      throw new BadRequestException(error instanceof Error ? error.message : String(error))
    }
  }


  async createOrganizationLeadV2(data:EventLeadHistoryDtoV2 ) {
    try {
      const organization = await this.organizationRepository.findOne(data.response.organizationId);
      const campaign = await this.campaignsV2Service.getCampaignById(data.response.campaignId)
      const { baseColumn } = campaign
      const { userOrganizationId } = baseColumn

      const organizationLead:OrganizationLeadDto = {
          lead:data.lead,
          organization:organization,
          recipientCompany:data.recipientCompany,
          talkingPoints:{}, // TODO: Add research to this
          campaignId:data.response.campaignId,
          userOrganizationId,
          leadStatus:LeadStatus.RESEARCHING
      } 
      const where:FindOptionsWhere<OrganizationLead> = {
          leadId:data.lead.id,
          organizationId:organization.id,
          recipientCompanyId:data.recipientCompany.id,
          campaignId:campaign.id
      }

      const newOrganizationLead = await data.queryRunner.updateOrCreate<OrganizationLead>(OrganizationLead,where,organizationLead)

      return newOrganizationLead
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      if (error instanceof Error) {
        this.logger.error(error.message)
      } else {
        this.logger.error(error)
      }
      throw new BadRequestException(error instanceof Error ? error.message : String(error))
    }
  }

  @OnEvent(Events.LEAD_COMMUNICATED)
  async createLeadCommunication(data: CreateLeadCommunicationDto) {
    const organizationLead = await this.organizationLeadRepository.findOne({where: {id: data.organizationLeadId}});

      await this.organizationLeadRepository.update(
        { id: data.organizationLeadId },
        {
          lastContactedAt: new Date(),
          ...(organizationLead.leadStatus === LeadStatus.IN_WORKFLOW && { leadStatus: LeadStatus.CONTACTED }),
          ...( data.isIncoming && { isRead:false } )
        }
      );
  } 

  @OnEvent(Events.RECIEVED_NOTIFICATION)
  async updateLeadStatusToReplied( organizationLeadId: number ) {
    const organizationLead = await this.organizationLeadRepository
      .findOne({
        where: {
          id: organizationLeadId
        },
        relations:{
          lead:true,
          campaign:{
            baseColumn:{
              userOrganization:{
                user: true
              }
            }
          }
        }
      })
    
    if( organizationLead && organizationLead.leadStatus !== LeadStatus.REPLIED ) {
      await this.organizationLeadRepository.update({id:organizationLead.id},{leadStatus:LeadStatus.REPLIED})
    }

    const { photoURL, firstName, lastName } = organizationLead.lead
    const { userOrganization} = organizationLead.campaign.baseColumn
    const { userId, user } = userOrganization
    
    const data = {
      name: lastName ? `${firstName} ${lastName}`.trim() : firstName,
      photoURL
    }

    const slackMessage = `Message received from ${data.name} from  ${ organizationLead.campaign.name } Campaign 🚀`

    const notificationEvent: NotificationEvent = {
      type: NotificationType.LEAD_REPLIED,
      channels: [ NotificationChannel.WHATSAPP , NotificationChannel.SLACK, NotificationChannel.SSE ],
      data: {
       [ NotificationChannel.WHATSAPP ] : {
          userOrganizationId: organizationLead.campaign.baseColumn.userOrganizationId,
          parameters: [data.name,organizationLead.campaign.name , new Date().toLocaleDateString() ],
          organizationId: organizationLead.organizationId,
        },
        [ NotificationChannel.SLACK ] : {
          organizationId: organizationLead.organizationId,
          slackMessage
        },
        [ NotificationChannel.SSE ] : {
          userId,
          message: NotificationMessage.LEAD_REPLIED,
          additionalData: data,
          organizationId: organizationLead.organizationId,
        }
      }
    }

    const replyDto:EmailReplyParams = {
      to: user.email,
      from: `${firstName} ${lastName}`.trim()
    }
    
    this.eventEmitter.emit( Events.REPLY_RECEIVED_EMAIL,replyDto)
    this.eventEmitter.emit( Events.SEND_NOTIFICATION_EVENT, notificationEvent )
  }
}
