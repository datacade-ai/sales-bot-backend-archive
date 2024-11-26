import { Injectable } from '@nestjs/common';
import { EventMessageRepository } from './event-message.repository';

@Injectable()
export class EventMessageService {
  constructor(
    private readonly eventMessageRepository: EventMessageRepository
  ) {}

  async createEventLog(eventData: {
    eventType: string;
    payload: unknown;
    status: 'PROCESSED' | 'FAILED';
    error?: string;
  }) {

    await this.eventMessageRepository.save({
      eventType: eventData.eventType,
      payload: eventData.payload,
      status: eventData.status,
      error: eventData.error
    });
  }
}
