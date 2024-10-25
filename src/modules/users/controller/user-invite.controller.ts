import { Controller, Post, Body, UsePipes, ValidationPipe, Param, Get } from '@nestjs/common';
import { BaseInviteDto } from '../dto/user-invite.dto';
import { Organization } from 'src/decorators/organization.decorator';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';
import { UserInviteService } from '../service/user-invite.service';
import { SkipAuth, SkipPermission } from 'src/guards/skip.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { Role } from 'src/guards/role.decorator';

@Controller('user-invite')
export class UserInviteController {
  constructor(
    private readonly userInviteService: UserInviteService
) {}

  @Role([ Roles.SUPER_USER ])
  @UsePipes(new ValidationPipe({ transform: true }))
  @Post("owner")
  async createOwnerInvite( @Body() ownerInviteDto: BaseInviteDto ) {
    ownerInviteDto.role = Roles.ORGANIZATION_OWNER;
    return this.userInviteService.createUserInvite(ownerInviteDto);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER ])
  @UsePipes(new ValidationPipe({ transform: true }))
  @Post("with-organization")
  async createUserInvite(
    @Body() userInviteDto: BaseInviteDto,   
    @Organization() organization: UserOrganizations
  ) {

    const memberInviteDto = {
      ...userInviteDto,
      organizationId: organization.id
    }

    return this.userInviteService.createUserInvite(memberInviteDto);
  }

  @SkipAuth()
  @SkipPermission()
  @Get("validate/:token")
  async validateInviteToken(
    @Param('token') token: string
  ) {
    return this.userInviteService.fetchDetailsByInviteToken(token);
  }
}

