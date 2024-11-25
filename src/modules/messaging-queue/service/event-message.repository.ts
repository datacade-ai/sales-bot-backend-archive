import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventMessageLogEntity } from '../entity/event-messages.entity';

@Injectable()
export class EventMessageRepository {
  constructor(
    @InjectRepository(EventMessageLogEntity)
    private readonly repository: Repository<EventMessageLogEntity>,
  ) {}

  async save(data: Partial<EventMessageLogEntity>) {

    await this.repository.save(data).catch((error)=>{
        throw new BadRequestException(error);
    })

  }
}
