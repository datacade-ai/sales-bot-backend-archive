import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CustomRequest } from './customRequest.dto';
import { UserOrganizations } from '../modules/roles/entities/userOrganization.entity';
import { dataSource } from '../common/db/config/db.config';

export const UserOrganization = createParamDecorator<unknown, ExecutionContext, Promise<UserOrganizations>>(
  async (data: unknown, ctx: ExecutionContext) => {
    const request: CustomRequest = ctx.switchToHttp().getRequest();
    const repository = dataSource.getRepository(UserOrganizations);
    const userOrganization = await repository.findOne({
      where: {
        id: request.user.userOrganizationId
      }
    });

    return userOrganization;
  },
);
