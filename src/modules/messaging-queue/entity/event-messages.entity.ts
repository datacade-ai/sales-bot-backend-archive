import { BaseEntity } from 'src/entity-base/base.entity';
import { Entity, Column } from 'typeorm';

@Entity('event_messages_log')
export class EventMessageLogEntity extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  eventType: string;

  @Column({ type: 'jsonb', nullable: true })
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payload: Record<string, any>;

  @Column({ type: 'varchar', length: 255, nullable: true })
  error: string;

  @Column({ type: 'varchar', length: 50 })
  status: 'PROCESSED' | 'FAILED';
}
