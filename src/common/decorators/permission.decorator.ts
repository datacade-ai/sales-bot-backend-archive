import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { Roles } from '../db/seeds/utils/enums';
import { dataSource } from '../db/config/db.config';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';

export const UserOrganizationsPermissions = createParamDecorator(   
  async (data: unknown, ctx: ExecutionContext ) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as PayloadDto;

    if (!user) {
      throw new Error('User not found in request');
    }

    const userOrganizationRepository = dataSource.getRepository(UserOrganizations);

    if ( [ Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN ].includes(user.role) ) {

      const userOrganizations = await userOrganizationRepository.find({
        where:{
            organizationId: user.organizationId
        }
      })

      return userOrganizations.map( (userOrgaization) => userOrgaization.id );
    } 

    return [ user.userOrganizationId ]
  }
);