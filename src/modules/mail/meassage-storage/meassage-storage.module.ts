import { forwardRef, Module } from '@nestjs/common';
import { EmailStorage } from './emailStorage.service';
import { ThreadManagerService } from './threadManager.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailThreadCommunication } from './entities/emailSentRec.entity';
import { EmailThreads } from './entities/emailThread.entity';
import { UsersModule } from 'src/modules/home/redacted';
import { MailModule } from '../mail.module';
import { LeadManagementModule } from 'src/modules/lead-management/leadManagement.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([EmailThreadCommunication,EmailThreads]),
        UsersModule,
        forwardRef(() => MailModule),
        forwardRef(() => LeadManagementModule)
    ],
    controllers: [],
    providers: [EmailStorage,ThreadManagerService],
    exports: [EmailStorage,ThreadManagerService]
})
export class MeassageStorageModule {}
