import { Module, forwardRef } from '@nestjs/common';
import { UserOrganizationService } from './userOrganization.service';
import { RolesController } from './roles.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOrganization } from './entities/userOrganization.entity';
import { User } from 'src/modules/home/redacted/user.entity';
import { Organization } from 'src/modules/organization/entities/organization.entity';
import { OrganizationModule } from 'src/modules/organization/organization.module';
import { UsersModule } from 'src/modules/home/redacted';
import { AuthModule } from 'src/modules/auth/auth.module';
import {RoleService} from './role.service';
import {Role} from './entities/roles.entity'

@Module({
  controllers: [RolesController],
  providers: [UserOrganizationService,RoleService],
  imports: [
    TypeOrmModule.forFeature([UserOrganization, User, Organization,Role]),
    forwardRef(() => OrganizationModule),
    forwardRef(() => UsersModule),
    forwardRef(() => AuthModule)
  ],
  exports: [UserOrganizationService,RoleService],
})
export class RolesModule {}
