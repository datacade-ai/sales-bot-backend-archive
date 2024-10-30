import { BadRequestException, Injectable } from '@nestjs/common';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { RoleHierarchy } from '../enum/role-hierarchy.enum';

@Injectable()
export class RoleHierarchyService {
  private getRoleLevel(role: Roles): number {
    switch (role) {
      case Roles.SUPER_USER:
        return RoleHierarchy.SUPER_USER;
      case Roles.ORGANIZATION_OWNER:
        return RoleHierarchy.ORGANIZATION_OWNER;
      case Roles.ORGANIZATION_ADMIN:
        return RoleHierarchy.ORGANIZATION_ADMIN;
      case Roles.ORGANIZATION_MEMBER:
        return RoleHierarchy.ORGANIZATION_MEMBER;
      default:
        return 0;
    }
  }

  canManageRole(managerRole: Roles, targetRole: Roles) {
    const managerLevel = this.getRoleLevel(managerRole);
    const targetLevel = this.getRoleLevel(targetRole);

    if ( managerLevel <= targetLevel ){
      throw new BadRequestException('You cannot manage this role');
    }
  }
}
