import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { dataSource } from '../common/db/config/db.config';
import { Users } from '../modules/home/redacted/user.entity';

export const User = createParamDecorator<unknown, ExecutionContext, Promise<Users>>(
  async (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const repository = dataSource.getRepository(Users);
    const user = await repository.findOne({
      where: {
        id: request.user.userId
      }
    });

    return user;
  },
);
