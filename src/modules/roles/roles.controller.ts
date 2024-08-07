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

@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: UserOrganizationService) {}

  @Post()
  create(@Body() createRoleDto: CreateRoleDto, @Req() req: Request) {
    const user = req['user'] as PayloadDto;
    return this.rolesService.create(createRoleDto, user);
  }

  @Get()
  findAll(@Req() req: Request) {
    const user = req['user'] as PayloadDto;
    const organizationId = user.organizationIds[0];
    return this.rolesService.findAll(organizationId);
  }

  @Get(':userId')
  findOne(
    @Req() req: Request,
    @Param('userId') userId: number,
  ) {
    const user = req['user'] as PayloadDto;
    const organizationId = user.organizationIds[0];
    return this.rolesService.findOne(organizationId, userId);
  }

  @Patch()
  update(
    updateRoleDto: UpdateRoleDto,
    @Req() req: Request,
  ) {
    const user = req['user'] as PayloadDto;
    const organizationId = user.organizationIds[0];
    return this.rolesService.update(updateRoleDto, organizationId);
  }

  @Delete(':userId')
  remove(
    @Req() req: Request,
    @Param('userId') userId: number,
  ) {
    const user = req['user'] as PayloadDto;
    const organizationId = user.organizationIds[0];
    return this.rolesService.remove(organizationId, userId);
  }
}
