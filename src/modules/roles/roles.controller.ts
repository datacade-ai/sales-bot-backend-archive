import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { UserOrganizationService } from './userOrganization.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { ApiTags } from '@nestjs/swagger';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { User } from 'src/decorators/user.decorator';
import { Users } from '../home/redacted/user.entity';
import { UserOrganization } from 'src/decorators/userOrganization.decorator';
import { UserOrganizations } from './entities/userOrganization.entity';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';

@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: UserOrganizationService) {}

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER])
  @Post()
  create(@Body() createRoleDto: CreateRoleDto, @User() user:Users) {
    return this.rolesService.create(createRoleDto, user.id);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER])
  @Get()
  findAll(@UserOrganization() userOrganization:UserOrganizations) {
    return this.rolesService.findAll(userOrganization.id);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER])
  @Get(':userId')
  findOne(
    @Param('userId') userId: number,
    @User() user:PayloadDto
  ) {
    const userOrganization = user.userOrganizationId[0];
    return this.rolesService.findOne(userOrganization.id, userId);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER])
  @Patch()
  update(
    updateRoleDto: UpdateRoleDto,
    @User() user:PayloadDto
  ) {    
    const userOrganization = user.userOrganizationId[0]; 
    return this.rolesService.update(updateRoleDto, userOrganization.id);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER])
  @Delete(':userId')
  remove(
    @Param('userId') userId: number,
    @User() user:PayloadDto
  ) {
    const userOrganization = user.userOrganizationId[0];

    return this.rolesService.remove(userOrganization.id, userId);
  }
}
