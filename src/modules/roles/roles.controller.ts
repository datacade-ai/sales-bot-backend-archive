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


@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: UserOrganizationService) {}

  @Post()
  create(@Body() createRoleDto: CreateRoleDto, @User() user:Users) {
    return this.rolesService.create(createRoleDto, user.id);
  }

  @Get()
  findAll(@UserOrganization() userOrganization:UserOrganizations) {
    return this.rolesService.findAll(userOrganization.id);
  }

  @Get(':userId')
  findOne(
    @Param('userId') userId: number,
    @User() user:PayloadDto
  ) {
    const userOrganization = user.userOrganizationId[0];
    return this.rolesService.findOne(userOrganization.id, userId);
  }

  @Patch()
  update(
    updateRoleDto: UpdateRoleDto,
    @User() user:PayloadDto
  ) {    
    const userOrganization = user.userOrganizationId[0]; 
    return this.rolesService.update(updateRoleDto, userOrganization.id);
  }

  @Delete(':userId')
  remove(
    @Param('userId') userId: number,
    @User() user:PayloadDto
  ) {
    const userOrganization = user.userOrganizationId[0];

    return this.rolesService.remove(userOrganization.id, userId);
  }
}
