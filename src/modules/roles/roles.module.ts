import { Module, forwardRef } from '@nestjs/common';
import { UserOrganizationService } from './userOrganization.service';
import { RolesController } from './roles.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOrganizations } from './entities/userOrganization.entity';
import { Users } from 'src/modules/home/redacted/user.entity';
import { Organizations } from 'src/modules/organization/entities/organization.entity';
import { OrganizationModule } from 'src/modules/organization/organization.module';
import { UsersModule } from 'src/modules/home/redacted';
import { AuthModule } from 'src/modules/auth/auth.module';
import {RoleService} from './role.service';
import {Role} from './entities/roles.entity'
import { RoleHierarchyService } from './service/role-hierarchy.service';

@Module({
  controllers: [RolesController],
  providers: [
    UserOrganizationService,
    RoleService,
    RoleHierarchyService
  ],
  imports: [
    TypeOrmModule.forFeature([UserOrganizations, Users, Organizations,Role]),
    forwardRef(() => OrganizationModule),
    forwardRef(() => UsersModule),
    forwardRef(() => AuthModule)
  ],
  exports: [
    UserOrganizationService,
    RoleService,
    RoleHierarchyService
  ],
})
export class RolesModule {}
