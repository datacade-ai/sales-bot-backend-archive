import { Injectable } from '@nestjs/common';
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
}
