import { BaseEntity } from 'src/entity-base/base.entity';
import { Entity, Column } from 'typeorm';
@Entity('channel')

export class Channel extends BaseEntity{

  @Column({ name: 'name', type: 'varchar', length: 255 })
  name: string;
}
