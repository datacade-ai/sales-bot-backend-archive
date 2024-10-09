import { BadRequestException, Inject, Injectable, Logger } from "@nestjs/common";
import { FindOptionsWhere, Repository } from "typeorm";
import { LeadContactHistory } from "./entities/leadContactHistory.entity";
import { LeadEmploymentHistory } from "./entities/leadEmploymentHistory.entity";
import { OrganizationLead } from "./entities/organizationLeads.entity";
import { OrganizationService } from "../organization/organization.service";
import { BaseHistoryDto } from "./dto/baseHistory.dto";
import { EventLeadHistoryDto } from "./dto/event-lead-employment-history.dto";
import { OrganizationLeadDto } from "./dto/organization-lead.dto";
import { response } from "express";
import { CreateLeadCommunicationDto } from "./dto/lead-communication.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { LeadCommunication } from "./entities/leadCommunication.entity";
import { OnEvent } from "@nestjs/event-emitter";
import { Events } from "src/events/events.enum";

@Injectable()
export class LeadListenerService {

  logger = new Logger(LeadListenerService.name)

  constructor(
    @Inject(OrganizationService)
    private readonly organizationRepository: OrganizationService,

    @InjectRepository(LeadCommunication)
    private readonly leadCommunicationRepository: Repository<LeadCommunication>,

    @InjectRepository(OrganizationLead)
    private readonly organizationLeadRepository: Repository<OrganizationLead>
  ) {}

  async createLeadEmploymentHistory(data:EventLeadHistoryDto) {
    try {
      const leadEmploymentHistory:BaseHistoryDto = {
          lead:data.lead,
          history:data.response.recipient_employee_apollo.employment_history
      }
      return data.queryRunner.updateOrCreate<LeadEmploymentHistory>(LeadEmploymentHistory,{lead:{id:data.lead.id}},leadEmploymentHistory)
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      throw new BadRequestException("Error creating lead employment history",error.message)
    } 
  }

  async createLeadEducationHistory(data:EventLeadHistoryDto) {
    // const leadEmploymentHistory:BaseHistoryDto = {
    //     lead:data.lead,
    //     history:data.response.recipient_employee_apollo.employment_history
    // }
    // data.queryRunner.create(LeadEmploymentHistory,leadEmploymentHistory)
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
      return data.queryRunner.updateOrCreate<LeadContactHistory>(LeadContactHistory,{lead:{id:data.lead.id}},leadEmploymentHistory)
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      throw new BadRequestException(error.message)
    } 
  }

  async createOrganizationLead(data:EventLeadHistoryDto) {
    try {
      const organization = await this.organizationRepository.findOne(data.response.organization_id);
      
      const organizationLead:OrganizationLeadDto = {
          lead:data.lead,
          organization:organization,
          personaId:data.personaId,
          recipientCompany:data.recipientCompany,
          talkingPoints:data.response.research,
          campaignId:data.response.campaign_id
      }
      
      const where:FindOptionsWhere<OrganizationLead> = {
          leadId:data.lead.id,
          organizationId:organization.id,
          recipientCompanyId:data.recipientCompany.id
      }

      const newOrganizationLead = await data.queryRunner.updateOrCreate<OrganizationLead>(OrganizationLead,where,organizationLead)

      return newOrganizationLead
    } catch (error) {
      data.queryRunner.rollbackTransaction()
      this.logger.error(error.message)
      throw new BadRequestException(error.message)
    }
  }

  @OnEvent(Events.LEAD_COMMUNICATED)
  async createLeadCommunication(data:CreateLeadCommunicationDto) {
    const leadCommunication = this.leadCommunicationRepository.create(data);
    await this.leadCommunicationRepository.save(leadCommunication);
    this.logger.log(`Lead communication created with id ${leadCommunication.id}`);

    const organizationLead = await this.organizationLeadRepository.findOne({
      where: {
        id: data.organizationLeadId
      }
    });

    organizationLead.lastContactedAt = new Date();
    await this.organizationLeadRepository.save(organizationLead);
  }
}