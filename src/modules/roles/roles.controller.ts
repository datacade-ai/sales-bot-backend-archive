import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ValidationPipe
} from '@nestjs/common';
import { UserOrganizationService } from './userOrganization.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { ApiTags } from '@nestjs/swagger';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { User } from 'src/decorators/user.decorator';
import { Users } from '../home/redacted/user.entity';
import { UserOrganization } from 'src/decorators/userOrganization.decorator';
import { UserOrganizations } from './entities/userOrganization.entity';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { UserOrganizationRole } from 'src/decorators/user-organization-role.decorator';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from '../organization/entities/organization.entity';
import { AddWhatsappDto } from './dto/add-whatsapp.dto';

@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: UserOrganizationService) {}

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
  @Post()
  create(@Body() createRoleDto: CreateRoleDto, @User() user:Users) {
    return this.rolesService.create(createRoleDto, user.id);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN, Roles.ORGANIZATION_MEMBER])
  @Get('user-organization')
  async getUserOrganization(
    @UserOrganization() context:UserOrganizations
  ) {
    return this.rolesService.getUserOrganizationDetails(context.id);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
  @Get()
  findAll(@UserOrganization() userOrganization:UserOrganizations) {
    return this.rolesService.findAll(userOrganization.id);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
  @Get(':userId')
  findOne(
    @Param('userId') userId: number,
    @User() user:PayloadDto
  ) {
    const userOrganization = user.userOrganizationId[0];
    return this.rolesService.findOne(userOrganization.id, userId);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN, Roles.ORGANIZATION_MEMBER])
  @Patch('user-organization/toggle-whatsapp-notification')
  async toggleStatus(
    @UserOrganization() context:UserOrganizations
  ) {
    try {
      await this.rolesService.toggleWhatsappNotification(context.id);
      return { success: true, message: 'Whatsapp notification toggled successfully' };
    } catch (error) {
      return { success: false, message: 'Failed to toggle whatsapp notification' };
    }
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN, Roles.ORGANIZATION_MEMBER])
  @Patch('user-organization/add-whatsapp-phone-number')
  async addWhatsappPhoneNumber(
    @UserOrganization() context:UserOrganizations,
    @Body( new ValidationPipe({ transform: true })) body: AddWhatsappDto 
  ) {
    try {
      await this.rolesService.addWhatsappPhoneNumber(context.id, body.whatsappPhoneNumber );
      return { success: true, message: 'Whatsapp phone number added successfully' };
    } catch (error) {
      return { success: false, message: 'Failed to add whatsapp phone number' };
    }
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN])
  @Patch('/user-organization/:userOrganizationId')
  update(
    @Param('userOrganizationId') userOrganizationId: number,
    @Body() body: { role: Roles },
    @UserOrganizationRole() contextRole: Roles,
    @User() user:Users,
    @Organization() organization:Organizations
  ) {    

    return this.rolesService.update(
      { contextRole:contextRole,contextUserId:user.id,contextOrganizationId:organization.id },
      body.role,
      userOrganizationId
    );
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN])
  @Patch('user-organization/:userOrganizationId/toggle-status')
  remove(
    @Param('userOrganizationId') userOrganizationId: number,
    @UserOrganizationRole() contextRole: Roles,
    @Organization() organization:Organizations
  ) {
    return this.rolesService.toggleStatus(
      { contextRole:contextRole,contextOrganizationId:organization.id},
      userOrganizationId);
  }
}