import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  UpdateDateColumn,
  CreateDateColumn,
} from 'typeorm';
import { Action } from '../dto/action.enum';
import { Condition } from '../dto/condition.enum';
import { ApiPaths } from '../dto/paths.enum';
import { FrontendAssetEnum } from '../dto/frontendAssets.enum';

@Entity({ name: 'attributes' })
export class Attribute {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar' })
  action: Action;

  @Column({type:"varchar"})
  subject: ApiPaths | FrontendAssetEnum;

  @Column({ type: 'jsonb', nullable: true })
  conditions: Record<string, string>;

  @Column({ name: 'role_id' })
  roleId: number;

  @Column({name:"is_frontend",default:false})
  isFrontend:boolean

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by' })
  createdBy: number;

  @Column({ name: 'updated_by', nullable: true })
  updatedBy: number;

  @Column({ name: 'is_deleted', default: false })
  isDeleted: boolean;
}
