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
import { EmailStorage } from './emailStorage.service';
import { EmailThreads } from './entities/emailThread.entity';
import { EmailSentRec } from './entities/emailSentRec.entity';
import { OutlookModule } from './outlook/outlook.module';
@Module({
  imports:[
    TypeOrmModule.forFeature([MailboxAccount,User,EmailThreads,EmailSentRec]),
    AuthModule,
    RolesModule,
    forwardRef(()=>GmailModule),
    forwardRef(()=>OutlookModule)
  ],
  controllers: [MailController],
  providers: [
    MailService,
    EmailService,
    EmailStorage,
  ],
  exports: [
    MailService,
    EmailStorage
  ]
})
export class MailModule {}
