import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { PayloadDto } from '../../../guards/dto/payload.dto';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({})
  name: string;

  @Column({})
  email: string;

  @Column({})
  designation: string;

  @Column({})
  department: string;

  @Column({})
  linkedin: string;

  @Column({})
  phone: string;

  @Column({})
  password: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by',nullable:true })
  createdBy: number;

  @Column({ name: 'updated_by',nullable:true})
  updatedBy: number;

  @Column({ default: false, name: 'is_deleted' })
  isDeleted: boolean;

  toJSON(): PayloadDto {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      designation: this.designation,
      department: this.department,
      linkedin: this.linkedin,
      phone: this.phone,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
