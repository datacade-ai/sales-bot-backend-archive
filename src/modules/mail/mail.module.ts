import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { MailController } from './mail.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailboxAccount } from './entities/mailboxAccount.entity';
import { User } from '../home/redacted/user.entity';
import { EmailService } from './email.service';
import { AuthModule } from '../auth/auth.module';
import { RolesModule } from '../roles/roles.module';
import { GmailModule } from './gmail/gmail.module';
import { forwardRef } from '@nestjs/common';
import { OutlookModule } from './outlook/outlook.module';
import { UsersModule } from '../home/redacted';
import { EnrichmentService } from './emailEnrichment.service';
import { GeneratedEmailManagementModule } from '../generated-email-management/generatedMessageManagement.module';
import { MeassageStorageModule } from './meassage-storage/meassage-storage.module';
import { GmailService } from './gmail/gmail.service';
@Module({
  imports:[
    TypeOrmModule.forFeature([MailboxAccount,User]),
    AuthModule,
    RolesModule,
    UsersModule,
    forwardRef(()=>GmailModule),
    forwardRef(()=>OutlookModule),
    forwardRef(()=>GeneratedEmailManagementModule),
    forwardRef(()=>MeassageStorageModule)
  ],
  controllers: [MailController],
  providers: [
    MailService,
    EmailService,
    EnrichmentService
  ],
  exports: [
    MailService,
    EnrichmentService,
    EmailService
  ]
})
export class MailModule {}
