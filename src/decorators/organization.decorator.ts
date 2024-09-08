import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CustomRequest } from './customRequest.dto';
import { Organizations } from '../modules/organization/entities/organization.entity';

export const Organization = createParamDecorator<unknown, ExecutionContext, Organizations>(
  (data: unknown, ctx: ExecutionContext) => {
    const request: CustomRequest = ctx.switchToHttp().getRequest();
    return request.user.organizationIds[0];
  },
);
