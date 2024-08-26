import {
  AbilityBuilder,
  AbilityClass,
  InferSubjects,
  PureAbility,
} from '@casl/ability';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { Inject, Injectable } from '@nestjs/common';
import { Action } from '../dto/action.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Attribute } from '../entities/attribute.entity';
import { Repository } from 'typeorm';
import { ApiPaths } from '../dto/paths.enum';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { FrontendAssetEnum } from '../dto/frontendAssets.enum';

type Subjects = ApiPaths | 'all' | FrontendAssetEnum;

export type AppAbility = PureAbility<[Action, Subjects]>;

@Injectable()
export class CaslAbilityFactory {
  constructor(
    @Inject(UserOrganizationService)
    private rolesService: UserOrganizationService,

    @InjectRepository(Attribute)
    private attributeRepository: Repository<Attribute>,
  ) {}

  async createForUser(user: PayloadDto) {
    // get ability instance
    const builder = new AbilityBuilder<
      PureAbility<[Action, Subjects]>
    >(PureAbility as AbilityClass<AppAbility>);

    // get the users roles and his permissions
    const organization = user.organizationIds[0];
    const userRole = await this.getRole(user.id, organization.id);
    const permissions = await this.getPermissionsForRole(userRole.role.id);
    
    for (var permission of permissions) {
      var subject = permission.subject
      var action = permission.action;

      builder.can(action, subject);
    }

    return builder.build();
  }

  async getRole(userId: number, organizationId: number) {
    return await this.rolesService.getUserOrganizationRole(
      userId,
      organizationId,
    );
  }

  async getPermissionsForRole(roleId: number) {
    return await this.attributeRepository.find({
      where: {
        role: {id:roleId},
      },
    });
  }
}
