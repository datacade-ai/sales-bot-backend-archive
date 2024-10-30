import { Roles } from "../db/seeds/utils/enums";

export interface UserContext {
  contextRole?: Roles;
  contextUserId?: number;
  contextOrganizationId?: number;
}
