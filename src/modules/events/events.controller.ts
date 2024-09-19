import { Controller,Sse,MessageEvent, Param, Post, Body, Query, Logger, UsePipes, ValidationPipe, Header, UseInterceptors } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Event, EventsService } from './events.service';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { DataDto, NotificationDto } from './dto/notification.dto';
import { CustomJwtService } from '../auth/jwt/jwt.service';

@Controller('events')
export class EventsController {

    private logger = new Logger(EventsController.name);
    constructor(
        private readonly eventService: EventsService,
        private readonly jwtService: CustomJwtService
    ) {}

    @Sse('sse')
    @SkipPermission()
    @SkipAuth()
    @SkipOrganization()
    async sse(@Query('token') token: string): Promise<Observable<MessageEvent>> {
        const decodedToken = await this.jwtService.verifyToken(token);
        const id = decodedToken.id;
        console.log(id);
        return this.eventService.getEventStream(id);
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
        this.logger.log(`Notification sent to user ${userId}`);
        return notificationDto;
    }
}
