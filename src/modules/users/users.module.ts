import { Module, forwardRef } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { Users } from './entities/user.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organizations } from 'src/modules/organization/entities/organization.entity';
import { PasswordHashingService } from './password-hashing.service';
import { AuthModule } from 'src/modules/auth/auth.module';
import { AuthGuard } from 'src/guards/auth.guard';
import { RolesModule } from 'src/modules/roles/roles.module';
import { AttributesModule } from 'src/modules/attributes/attributes.module';
import { UserInviteService } from './service/user-invite.service';
import { UserInvite } from './entities/user-invite.entity';
import { UserInviteRepository } from './repository/user-invite.repository';
import { UserInviteController } from './controller/user-invite.controller';
import { AiCommunicationModule } from '../ai-communication/aiCommunication.module';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      Users, 
      Organizations,
      UserInvite
    ]),
    forwardRef(() => AuthModule),
    forwardRef(() => RolesModule),
    AttributesModule,
    AiCommunicationModule
  ],
  controllers: [UsersController,UserInviteController  ],
  providers: [
    UsersService, 
    PasswordHashingService, 
    AuthGuard , 
    UserInviteService, 
    UserInviteRepository
  ],
  exports: [
    UsersService, 
    PasswordHashingService,
    UserInviteService,
    
  ],
})
export class UsersModule {}
