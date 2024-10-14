import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne
} from 'typeorm';
import { Action } from '../dto/action.enum';
import { ApiPaths } from '../dto/paths.enum';
import { FrontendAssetEnum } from '../dto/frontendAssets.enum';
import { BaseEntity } from 'src/entity-base/base.entity';
import { Role } from 'src/modules/roles/entities/roles.entity';

@Entity({ name: 'attributes' })
export class Attribute extends BaseEntity{
  @Column({ type: 'varchar' })
  action: Action;

  @Column({type:"varchar"})
  subject: ApiPaths | FrontendAssetEnum;

  @Column({ type: 'jsonb', nullable: true })
  conditions: Record<string, string>;

  @ManyToOne(() => Role, { eager: true })
  @JoinColumn({ name: 'role_id', foreignKeyConstraintName: 'role-attribute' })
  role: Role;

  @Column({ type: "int" , name: "role_id" , nullable: true })
  roleId: number;

  @Column({name:"is_frontend",default:false})
  isFrontend:boolean
}
