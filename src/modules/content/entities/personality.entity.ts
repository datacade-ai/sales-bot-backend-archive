import { BaseEntity } from 'src/entity-base/base.entity';
import { Column, Entity } from 'typeorm';

@Entity('personality')
export class PersonalityEntity extends BaseEntity {
  @Column({ type: 'text', name:'type', nullable: false })
  type: string;

  @Column({ type: 'text', name:'prompt', nullable: false })
  prompt: string;
}

