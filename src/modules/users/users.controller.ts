import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ApiTags, ApiResponse, ApiOperation } from '@nestjs/swagger';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { Request } from 'express';
import { User } from 'src/decorators/user.decorator';
import { UserOrganization } from 'src/decorators/userOrganization.decorator';
import { UserOrganizations } from '../roles/entities/userOrganization.entity';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @ApiOperation({ summary: 'Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: UserDto })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  create(@Body() createUserDto: UserDto) {
    return this.usersService.createUser(createUserDto as any);
  }

  @Post('admin')
  @ApiOperation({ summary: 'Admin Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: UserDto })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  adminCreateUser(
    @Body() createUserDto: UserDto,
    @User() user:PayloadDto
  ) {
    const userOrganization = user.userOrganizationId[0];
    return this.usersService.adminCreateUser(createUserDto as any, user.id, userOrganization.id);
  }

  @Get()
  @ApiOperation({ summary: 'Get All Users' })
  @ApiResponse({ status: 200, description: 'Users Found', type: [UserDto] })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  findAll(@UserOrganization() userOrganization: UserOrganizations) {
    return this.usersService.findAll(userOrganization.id);
  }

  @Get('/me')
  @ApiOperation({ summary: 'Get User By Id' })
  @ApiResponse({ status: 200, description: 'User Found', type: UserDto })
  @ApiResponse({ description: 'Not Found', status: 404 })
  findOne(@User() user:PayloadDto) {
    const returnData = {
      id: user.id,
      name: user.name,
      email: user.email,
      designation: user.designation,
      department: user.department,
      linkedin: user.linkedin,
      organization: user.organizationIds[0].name,
      role: user.userOrganizationId[0].role.name
    }

    return returnData;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update User By Id' })
  @ApiResponse({
    status: 200,
    description: 'User Updated',
    type: UpdateUserDto,
  })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Bad Request', status: 400 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @UserOrganization() userOrganization: UserOrganizations
  ) {
    return this.usersService.update(+id, updateUserDto, userOrganization.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete User By Id' })
  @ApiResponse({ status: 200, description: 'User Deleted' })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  remove(@Param('id') id: string, @UserOrganization() userOrganization: UserOrganizations) {

    return this.usersService.remove(+id, userOrganization.id);
  }
}
