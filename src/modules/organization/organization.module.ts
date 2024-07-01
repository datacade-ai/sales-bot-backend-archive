import { Module, forwardRef } from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { OrganizationController } from './organization.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Organization } from './entities/organization.entity';
import { User } from '../home/redacted/user.entity';
import { UserOrganization } from '../../modules/roles/entities/userOrganization.entity';
import { AuthModule } from '../auth/auth.module';
import { AuthGuard } from 'src/guards/auth.guard';
import { RolesModule } from 'src/modules/roles/roles.module';
import { AttributesModule } from 'src/modules/attributes/attributes.module';

@Module({
  controllers: [OrganizationController],
  providers: [OrganizationService, AuthGuard],
  exports: [OrganizationService],
  imports: [
    TypeOrmModule.forFeature([Organization, User, UserOrganization]),
    forwardRef(() => AuthModule),
    forwardRef(() => RolesModule)
  ],
})
export class OrganizationModule {}
