import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationLead } from '../entities/organizationLeads.entity';


@Injectable()
export class OrganizationLeadRepository {
  constructor(
    @InjectRepository(OrganizationLead)
    private readonly repository: Repository<OrganizationLead>,
  ) {}

  async create(organizationLead: Partial<OrganizationLead>){
    const lead = this.repository.create(organizationLead);
    await this.repository.save(lead);
  }

  async createMany(organizationLeads: Partial<OrganizationLead>[]){
    const leads = this.repository.create(organizationLeads);
    return this.repository.save(leads);
  }

  async findOne(organizationLeadId:number){
    return this.repository.findOne({
      where:{
        id:organizationLeadId
      }
    }).catch((error)=>{
      throw new BadRequestException(error)
    })
  }

  async findByLeadIdAndCampaignId(leadId:number,campaignId:number){
    return this.repository.findOne({
      where:{
        leadId,
        campaignId
      }
    }).catch((error)=>{
      throw new BadRequestException(error)
    })
  }

  async findCampaignAndLeadByOrganizationLeadId(organizationLeadId:number){
    return this.repository.findOne({
      where:{
        id:organizationLeadId
      },
      relations:{
        campaign:{
          baseColumn:{
            userOrganization:{
              organization:true
            }
          }
        },
        lead:true
      }
    }).catch((error)=>{
      throw new BadRequestException(error)
    })
  }
  
}