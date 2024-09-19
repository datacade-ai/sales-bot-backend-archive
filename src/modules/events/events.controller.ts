import { Controller,Sse,MessageEvent, Param, Post, Body, Query, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Event, EventsService } from './events.service';
import { User } from '../../decorators/user.decorator';
import { User as UserEntity } from '../home/redacted/user.entity';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { DataDto, NotificationDto } from './dto/notification.dto';

@Controller('events')
export class EventsController {

    private logger = new Logger(EventsController.name);
    constructor(
        private readonly eventService: EventsService
    ) {}

    @Sse('sse')
    @SkipPermission()
    @SkipAuth()
    @SkipOrganization()
    sse(@User() user: UserEntity): Observable<MessageEvent> {
        return this.eventService.getEventStream(user.id);
    }

    @Post('send-notification')
    @SkipPermission()
    @SkipAuth()
    @SkipOrganization()
    @UsePipes(new ValidationPipe({ transform: true }))
    sendNotification(@Query('userId') userId: number, @Body() data: DataDto) {
        const notificationDto:NotificationDto = {
            userId: Number(userId),
            data
        }
        this.eventService.sendNotification(notificationDto);

        return notificationDto;
    }
}
