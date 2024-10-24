import { Module, forwardRef } from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { OrganizationController } from './organization.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organizations } from './entities/organization.entity';
import { Users } from '../home/redacted/user.entity';
import { UserOrganizations } from '../../modules/roles/entities/userOrganization.entity';
import { AuthModule } from '../auth/auth.module';
import { AuthGuard } from 'src/guards/auth.guard';
import { RolesModule } from 'src/modules/roles/roles.module';
import { UsersModule } from '../home/redacted';

@Module({
  controllers: [OrganizationController],
  providers: [OrganizationService, AuthGuard],
  exports: [OrganizationService],
  imports: [
    TypeOrmModule.forFeature([Organizations, Users, UserOrganizations]),
    forwardRef(() => AuthModule),
    forwardRef(() => RolesModule),
    forwardRef(() => UsersModule)
  ],
})
export class OrganizationModule {}
