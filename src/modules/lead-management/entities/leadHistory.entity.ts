import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Lead } from './leads.entity';
import {BaseEntity} from "src/entity-base/base.entity";

@Entity('leads_history')
export class LeadsHistory  extends BaseEntity{
  @Column({ name: 'employment_history', type: 'jsonb', nullable: true })
  employmentHistory: string;

  @Column({ name: 'education_history', type: 'jsonb', nullable: true })
  educationHistory: string;

  @Column({ name: 'research', type: 'jsonb', nullable: true })
  research: string;

  @ManyToOne(() => Lead)
  @JoinColumn({ name: 'lead_id' })
  lead: Lead;
}
