import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CustomRequest } from './customRequest.dto';
import { Organizations } from '../modules/organization/entities/organization.entity';
import { dataSource } from '../common/db/config/db.config';

export const Organization = createParamDecorator<unknown, ExecutionContext, Promise<Organizations>>(
  async (data: unknown, ctx: ExecutionContext) => {
    const request: CustomRequest = ctx.switchToHttp().getRequest();
    const repository = dataSource.getRepository(Organizations);
    const organization = await repository.findOne({
      where: {
        id: request.user.organizationId
      }
    });
    
    return organization;
  },
);
