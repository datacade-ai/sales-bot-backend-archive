import { Injectable } from '@nestjs/common';
import { Subject, Observable } from 'rxjs';
import { filter } from 'rxjs/operators';
import { NotificationDto } from './dto/notification.dto';

export interface Event {
    userId: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: Record<string, any>;
}

@Injectable()
export class EventsService {
  private eventSubject = new Subject<Event>();

  getEventStream(userId: number): Observable<Event> {
    return this.eventSubject.pipe(
      filter(event => event.userId === userId)
    );
  }

  sendNotification(notificationDto: NotificationDto) {
    this.eventSubject.next(notificationDto);
  }
}