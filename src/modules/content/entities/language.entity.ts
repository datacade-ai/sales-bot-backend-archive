import { BaseEntity } from 'src/entity-base/base.entity';
import { Column, Entity } from 'typeorm';

@Entity('language')
export class LanguageEntity extends BaseEntity {
  @Column({ type: 'text', name:'language', nullable: false })
  language: string;

  @Column({ type: 'text', name:'flag_code', nullable: false })
  flagCode: string;
}

