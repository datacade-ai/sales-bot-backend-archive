import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { GoogleStrategy } from './gmail/google.strategy';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Mailbox } from './entities/mailbox.entity';
import { User } from '../home/redacted/user.entity';
import { SessionSerializer } from './gmail/google.serializer';
import { GmailService } from './gmail/gmail.service';
import { EmailService } from './gmail/email.service';

@Module({
  imports:[
    TypeOrmModule.forFeature([Mailbox,User])
  ],
  controllers: [MailController],
  providers: [
    MailService,
    GoogleStrategy,
    SessionSerializer,
    GmailService,
    EmailService
  ],
})
export class MailModule {}
