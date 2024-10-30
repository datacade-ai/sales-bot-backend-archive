import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CustomRequest } from './customRequest.dto';
import { Roles } from 'src/common/db/seeds/utils/enums';

export const UserOrganizationRole = createParamDecorator<unknown, ExecutionContext, Roles>(
  (data: unknown, ctx: ExecutionContext) => {
    const request: CustomRequest = ctx.switchToHttp().getRequest();
    return request.user.role;
  },
);
