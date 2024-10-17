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
@Module({
  imports: [
    TypeOrmModule.forFeature([Users, Organizations]),
    forwardRef(() => AuthModule),
    forwardRef(() => RolesModule),
    AttributesModule,
  ],
  controllers: [UsersController],
  providers: [UsersService, PasswordHashingService, AuthGuard],
  exports: [UsersService, PasswordHashingService],
})
export class UsersModule {}
