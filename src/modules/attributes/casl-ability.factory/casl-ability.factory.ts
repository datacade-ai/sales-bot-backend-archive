import {
  AbilityBuilder,
  AbilityClass,
  InferSubjects,
  PureAbility,
} from '@casl/ability';
import { User } from 'src/modules/home/redacted';
import { Organization } from 'src/modules/organization/entities/organization.entity';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { Inject, Injectable } from '@nestjs/common';
import { Action } from '../dto/action.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Attribute } from '../entities/attribute.entity';
import { Repository } from 'typeorm';
import { UserOrganization } from 'src/modules/roles/entities/userOrganization.entity';
import { Tables } from '../dto/tables.enum';

type Subjects = InferSubjects<typeof Organization | typeof User |typeof UserOrganization>| 'all';

export type AppAbility = PureAbility<[Action, Subjects]>;

@Injectable()
export class CaslAbilityFactory {
  constructor(
    @Inject(UserOrganizationService)
    private rolesService: UserOrganizationService,

    @InjectRepository(Attribute)
    private attributeRepository: Repository<Attribute>,
  ) {}

  async createForUser(user: number, organization: number) {
    // get ability instance
    const { can, cannot, build } = new AbilityBuilder<
      PureAbility<[Action, Subjects]>
    >(PureAbility as AbilityClass<AppAbility>);

    // get the users roles and his permissions
    const userRole = await this.getRole(user, organization);
    const permissions = await this.getPermissionsForRole(userRole.id);

    // loop through the permissions and create the ability
    permissions.forEach((permission) => {
      const subject = this.getSubject(permission.subject);
      const conditions = this.createPermission(permission.conditions, user);

      can(permission.action, subject, conditions);
    });

    return build();
  }

  createPermission(condition: string, user: number) {
    if (condition === 'owner') {
      return {
        createdBy: user,
      };
    }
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
        roleId: roleId,
      },
    });
  }

  getSubject(subj: string) {
    if (subj === Tables.USER) {
      return User;
    } else if (subj === Tables.Organization) {
      return Organization;
    } else if (subj === 'all') {
      return [User, Organization];
    }
  }
}
