import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { GoogleStrategy } from './gmail/google.strategy';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { User } from '../home/redacted/user.entity';
import { SessionSerializer } from './gmail/google.serializer';
import { GmailService } from './gmail/gmail.service';
import { EmailService } from './email.service';
import { MicrosoftStrategy } from './outlook/microsoft.strategy';
import { GraphProvider } from './outlook/graph.provider';
import { AuthModule } from '../auth/auth.module';
import { RolesModule } from '../roles/roles.module';
@Module({
  imports:[
    TypeOrmModule.forFeature([MailboxAccount,User]),
    AuthModule,
    RolesModule
  ],
  controllers: [MailController],
  providers: [
    MailService,
    GoogleStrategy,
    SessionSerializer,
    GmailService,
    EmailService,
    MicrosoftStrategy,
    GraphProvider
  ],
})
export class MailModule {}
