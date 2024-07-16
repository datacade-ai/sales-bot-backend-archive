import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { User } from '../home/redacted/user.entity';
import { EmailService } from './email.service';
import { MicrosoftStrategy } from './outlook/microsoft.strategy';
import { GraphProvider } from './outlook/graph.provider';
import { AuthModule } from '../auth/auth.module';
import { RolesModule } from '../roles/roles.module';
import { GmailModule } from './gmail/gmail.module';
import { forwardRef } from '@nestjs/common';
@Module({
  imports:[
    TypeOrmModule.forFeature([MailboxAccount,User]),
    AuthModule,
    RolesModule,
    forwardRef(()=>GmailModule)
  ],
  controllers: [MailController],
  providers: [
    MailService,
    EmailService,
    MicrosoftStrategy,
    GraphProvider,
  ],
  exports: [
    MailService
  ]
})
export class MailModule {}
