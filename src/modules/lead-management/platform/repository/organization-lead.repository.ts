import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrganizationLead } from 'src/modules/lead-management/platform/entities/organizationLeads.entity';
import { PaginationDto } from 'src/modules/common/dto/pagination-dto';
import { LeadStatus } from '../enum/lead-status.enum';

@Injectable()
export class OrganizationLeadRepository {
  constructor(
    @InjectRepository(OrganizationLead)
    private readonly repository: Repository<OrganizationLead>,
  ) {}

  async create(organizationLead: Partial<OrganizationLead>){
    const lead = this.repository.create(organizationLead);
    return this.repository.save(lead);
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

  async findOrganizationLeadsByUserOrganizationPermissions(
    userOrganizationPermissions: number[],
    query: PaginationDto
  ) {
    let { page, limit } = query;
    const skip = (page - 1) * limit;
    
    const queryBuilder = this.repository
      .createQueryBuilder('organizationLead')
      .innerJoinAndSelect('organizationLead.communications', 'communications')
      .innerJoinAndSelect('organizationLead.lead', 'lead')
      .where('organizationLead.userOrganizationId IN (:...userOrganizationPermissions)', {
        userOrganizationPermissions
      })
      .orderBy('organizationLead.id', 'DESC')
      .skip(skip)
      .take(limit);

    const [results, total] = await queryBuilder
      .getManyAndCount()
      .catch((error) => {
        throw new BadRequestException(error);
      });

    return {
      data: results,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getOrganizationLeadDataForResearch(organizationLeadId:number){
    return this.repository.findOne(
      {
        where:{
            id:organizationLeadId
        },
        relations:{
            lead:true,
            organization:true,
            recipientCompany:true,
            campaign:{
                approach:true,
                tone:true,
                personality:true,
                language:true
            }
        }
    }).catch((error)=>{
      throw new BadRequestException(error)
    })
  }

  async getErroredLeadsByCampaignId(campaignId:number){
    return this.repository.find({
      where:{
        campaignId,
        leadStatus:LeadStatus.ERROR_ON_RESEARCH
      }
    }).catch((error)=>{
      throw new BadRequestException(error)
    })
    
  }

  async getAllErroredLeads(){
    return this.repository.find({
      where:{
        leadStatus:LeadStatus.ERROR_ON_RESEARCH
      }
    })
  }
}