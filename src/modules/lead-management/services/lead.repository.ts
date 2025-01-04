import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lead } from '../entities/leads.entity';

@Injectable()
export class LeadRepository {
  constructor(
    @InjectRepository(Lead)
    private readonly repository: Repository<Lead>,
  ) {}

  async create(lead: Partial<Lead>) {
    const newLead = this.repository.create(lead);
    await this.repository.save(newLead);
  }

  async createMany(leads: Partial<Lead>[]) {
    const newLeads = this.repository.create(leads);
    return this.repository.save(newLeads);
  }
}
