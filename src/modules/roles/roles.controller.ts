import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  Delete,
} from '@nestjs/common';
import { UserOrganizationService } from './userOrganization.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { ApiTags } from '@nestjs/swagger';
import { Req } from '@nestjs/common';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { Request } from 'express';
import { User } from 'src/decorators/user.decorator';


@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: UserOrganizationService) {}

  @Post()
  create(@Body() createRoleDto: CreateRoleDto, @User() user:PayloadDto) {
    return this.rolesService.create(createRoleDto, user.id);
  }

  @Get()
  findAll(@User() user:PayloadDto) {
    const userOrganization = user.organizationIds[0];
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
