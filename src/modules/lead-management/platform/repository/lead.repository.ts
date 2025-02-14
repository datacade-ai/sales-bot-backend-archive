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

  create(lead: Partial<Lead>): Lead {
    const createdLead = this.repository.create(lead);
    return createdLead
  }

  async saveLead(lead: Lead): Promise<Lead> {
    return this.repository.save(lead);
  }

  async saveMany(leads: Lead[]): Promise<Lead[]> {
    return this.repository.save(leads);
  }

  async findOneByReferenceId(referenceId: string): Promise<Lead | null> {
    return this.repository.findOne({ where: { referenceId } });
  }

  async updateById(id: number, lead: Partial<Lead>) {
    await this.repository.update(id, lead);
  }

  async createMany(leads: Partial<Lead>[]) {
    const newLeads = this.repository.create(leads);
    return this.repository.save(newLeads);
  }
}
