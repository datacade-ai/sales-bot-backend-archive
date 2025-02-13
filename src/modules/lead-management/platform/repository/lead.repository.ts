import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lead } from 'src/modules/lead-management/platform/entities/leads.entity';

@Injectable()
export class LeadRepository {
  constructor(
    @InjectRepository(Lead)
    private readonly repository: Repository<Lead>,
  ) {}

  async create(lead: Partial<Lead>): Promise<Lead> {
    const createdLead = this.repository.create(lead);
    const newLead = await this.repository.save(createdLead);
    return newLead;
  }

  async createMany(leads: Partial<Lead>[]) {
    const newLeads = this.repository.create(leads);
    return this.repository.save(newLeads);
  }
}
