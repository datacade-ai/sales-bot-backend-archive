import { AppAbility } from '../casl-ability.factory/casl-ability.factory';
import { PolicyHandler } from './policy-handler.interface';
import { Action } from '../dto/action.enum';
import { Organization } from 'src/modules/organization/entities/organization.entity';
import { User } from 'src/modules/home/redacted';
import { UserOrganization } from 'src/modules/roles/entities/userOrganization.entity';

// User CRUD POLICIES
export class CreateUserPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Create, User);
  }
}

export class ReadUserPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Read, User);
  }
}

export class UpdateUserPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Update, User);
  }
}

export class DeleteUserPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Delete, User);
  }
}

// Organization CRUD POLICIES
export class CreateOrganizationPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Create, Organization);
  }
}

export class ReadOrganizationPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Read, Organization);
  }
}

export class UpdateOrganizationPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Update, Organization);
  }
}

export class DeleteOrganizationPolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Delete, Organization);
  }
}

// UserOrganization CRUD POLICIES

export class CreateRolePolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Create, UserOrganization);
  }
}

export class ReadRolePolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Read, UserOrganization);
  }
}

export class UpdateRolePolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Update, UserOrganization);
  }
}

export class DeleteRolePolicyHandler implements PolicyHandler {
  handle(ability: AppAbility) {
    return ability.can(Action.Delete, UserOrganization);
  }
}

