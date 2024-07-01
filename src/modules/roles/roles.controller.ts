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
  findAll(@Query('organizationId') organizationId: number) {
    return this.rolesService.findAll(organizationId);
  }

  @Get(':userId')
  findOne(
    @Query('organizationId') organizationId: number,
    @Param('userId') userId: number,
  ) {
    return this.rolesService.findOne(organizationId, userId);
  }

  @Patch()
  update(
    updateRoleDto: UpdateRoleDto,
    @Query('organizationId') organizationId: number,
  ) {
    return this.rolesService.update(updateRoleDto, organizationId);
  }

  @Delete(':userId')
  remove(
    @Query('organizationId') organizationId: number,
    @Param('userId') userId: number,
  ) {
    return this.rolesService.remove(organizationId, userId);
  }
}
