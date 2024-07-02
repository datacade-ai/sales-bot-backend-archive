import {
  Entity,
  Column,
  ManyToMany,
  PrimaryColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Organization {
  @PrimaryColumn({ type: 'int', generated: true })
  id: number;

  @Column()
  name: string;

  @Column({ name: 'legal_name' })
  legalName: string;

  @Column()
  domain: string;

  @Column()
  country: string;

  @Column()
  zipCode: string;

  @Column()
  description: string;

  @Column({ nullable: true })
  linkedin: string;

  @Column({ name: 'company_size' })
  companySize: string;

  @Column()
  revenue: string;

  @Column({name: 'current_owner'})
  currentOwner: number;

  @Column({ nullable: true, name: 'created_by' })
  createdBy: number;

  @Column({ nullable: true, name: 'updated_by' })
  updatedBy: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ default: false })
  isDeleted: boolean;
}
