import { Module, forwardRef } from '@nestjs/common';
import { AttributesService } from './attributes.service';
import { AttributesController } from './attributes.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesModule } from 'src/modules/roles/roles.module';
import { Attribute } from './entities/attribute.entity';
import { Role } from 'src/modules/roles/entities/roles.entity';
import { CaslAbilityFactory } from './casl-ability.factory/casl-ability.factory';
import { AuthModule } from 'src/modules/auth/auth.module';
import { OrganizationModule } from 'src/modules/organization/organization.module';

@Module({
  controllers: [AttributesController],
  providers: [AttributesService, CaslAbilityFactory],
  imports: [
    TypeOrmModule.forFeature([Attribute, Role]),
    RolesModule,
    AuthModule,
    forwardRef(() => OrganizationModule)
  ],
  exports: [CaslAbilityFactory],
})
export class AttributesModule {}
