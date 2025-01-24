import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { Users } from '../home/redacted/user.entity';
import { EmailService } from './email.service';
import { AuthModule } from '../auth/auth.module';
import { RolesModule } from '../roles/roles.module';
import { GmailModule } from './gmail/gmail.module';
import { forwardRef } from '@nestjs/common';
import { OutlookModule } from './outlook/outlook.module';
import { UsersModule } from '../home/redacted';
import { EnrichmentService } from './emailEnrichment.service';
// import { GeneratedEmailManagementModule } from '../generated-email-management/generatedMessageManagement.module';
import { MeassageStorageModule } from './meassage-storage/meassage-storage.module';
import { SendGridService } from './send-grid/services/send-grid.service';
import { MailboxAccountRepository } from './services/mail-account.repository';
import { MailServiceFactory } from './mail-service-factory';
import { MailboxHealthModule } from '../mailbox-health/mailboxHealth.module';

@Module({
  imports:[
    TypeOrmModule.forFeature([MailboxAccount,Users]),
    AuthModule,
    RolesModule,
    MailboxHealthModule,
    forwardRef(()=>UsersModule),
    forwardRef(()=>GmailModule),
    forwardRef(()=>OutlookModule),
    // forwardRef(()=>GeneratedEmailManagementModule),
    forwardRef(()=>MeassageStorageModule)
  ],
  controllers: [MailController],
  providers: [
    MailService,
    EmailService,
    EnrichmentService,
    SendGridService,
    MailboxAccountRepository,
    MailServiceFactory
  ],
  exports: [
    MailService,
    EnrichmentService,
    EmailService,
    MailServiceFactory
  ]
})
export class MailModule {}
