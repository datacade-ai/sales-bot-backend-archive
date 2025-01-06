import { Controller, Post, Body, UsePipes, ValidationPipe, Param, Get, Delete, BadRequestException } from '@nestjs/common';
import { BaseInviteDto } from '../dto/user-invite.dto';
import { Organization } from 'src/decorators/organization.decorator';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';
import { UserInviteService } from '../service/user-invite.service';
import { SkipAuth, SkipPermission } from 'src/guards/skip.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { Role } from 'src/guards/role.decorator';
import { UserOrganizationRole } from 'src/decorators/user-organization-role.decorator';
import { Organizations } from 'src/modules/organization/entities/organization.entity';
import { Logger } from '@nestjs/common';
@Controller('user-invite')
export class UserInviteController {
  
  private readonly logger = new Logger(UserInviteController.name);
  
  constructor(
    private readonly userInviteService: UserInviteService
) {}

  @Role([ Roles.SUPER_USER ])
  @UsePipes(new ValidationPipe({ transform: true }))
  @Post("owner")
  async createOwnerInvite( 
    @Body() ownerInviteDto: BaseInviteDto,
    @UserOrganizationRole() contextRole: Roles
  ) {
    try {
      this.logger.debug("Creating owner invite");
      ownerInviteDto.role = Roles.ORGANIZATION_OWNER;
      return await this.userInviteService.createUserInvite(contextRole,ownerInviteDto);
    } catch (error) {
      this.logger.error("Error creating owner invite", error);
      throw new BadRequestException(error);
    }
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN ])
  @UsePipes(new ValidationPipe({ transform: true }))
  @Post("with-organization")
  async createUserInvite(
    @Body() userInviteDto: BaseInviteDto,   
    @Organization() organization: UserOrganizations,
    @UserOrganizationRole() contextRole: Roles
  ) {

    const memberInviteDto = {
      ...userInviteDto,
      organizationId: organization.id
    }

    return this.userInviteService.createUserInvite(contextRole,memberInviteDto);
  }

  @SkipAuth()
  @SkipPermission()
  @Get("validate/:token")
  async validateInviteToken(
    @Param('token') token: string
  ) {
    return this.userInviteService.fetchDetailsByInviteToken(token);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN ])
  @Delete(":id")
  async deleteInvite(
    @Param("id") id: number,
    @UserOrganizationRole() contextRole: Roles,
    @Organization() organization:Organizations
  ) {
    return this.userInviteService.deleteUserInvite(
      { contextRole, contextOrganizationId:organization.id },
      id
    );
  }
}

