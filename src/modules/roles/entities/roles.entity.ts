import { BaseEntity } from 'src/entity-base/base.entity';
import {
  Entity,
  Column
} from 'typeorm';

@Entity({ name: 'roles' })
export class Role extends BaseEntity{
  @Column()
  name: string;
}
