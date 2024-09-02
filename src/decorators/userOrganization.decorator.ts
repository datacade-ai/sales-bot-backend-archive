import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CustomRequest } from './customRequest.dto';
import { UserOrganizations } from '../modules/roles/entities/userOrganization.entity';

export const UserOrganization = createParamDecorator<unknown, ExecutionContext, UserOrganizations>(
  (data: unknown, ctx: ExecutionContext) => {
    const request: CustomRequest = ctx.switchToHttp().getRequest();
    return request.user.userOrganizationId[0];
  },
);
