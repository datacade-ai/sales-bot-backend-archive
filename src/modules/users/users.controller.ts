import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ApiTags, ApiResponse, ApiOperation } from '@nestjs/swagger';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { User } from 'src/decorators/user.decorator';
import { UserOrganization } from 'src/decorators/userOrganization.decorator';
import { UserOrganizations } from '../roles/entities/userOrganization.entity';
import { Users } from './entities/user.entity';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { CreateOwnerDto } from './dto/create-owner.dto';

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
    return this.usersService.createUser(createUserDto );
  }

  @Post('owner')
  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @ApiOperation({ summary: 'Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: UserDto })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  @UsePipes(new ValidationPipe({ transform: true }))
  createOwner(@Body() createUserDto: CreateOwnerDto) {
    return this.usersService.createOwner(createUserDto );
  }
  
  
  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN])
  @Post('admin')
  @ApiOperation({ summary: 'Admin Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: UserDto })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  adminCreateUser(
    @Body() createUserDto: UserDto,
    @User() user:Users,
    @UserOrganization() userOrganization:UserOrganizations
  ) {
    return this.usersService.adminCreateUser(createUserDto, user.id, userOrganization.id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get()
  @ApiOperation({ summary: 'Get All Users' })
  @ApiResponse({ status: 200, description: 'Users Found', type: [UserDto] })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  findAll(@UserOrganization() userOrganization: UserOrganizations) {
    return this.usersService.findAll(userOrganization.id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])  
  @Get('/me')
  @ApiOperation({ summary: 'Get User By Id' })
  @ApiResponse({ status: 200, description: 'User Found', type: UserDto })
  @ApiResponse({ description: 'Not Found', status: 404 })
  findOne(@User() user:Users) {
    const returnData = {
      id: user.id,
      name: user.name,
      email: user.email,
      designation: user.designation,
      department: user.department,
      linkedin: user.linkedin
    }

    return returnData;
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Patch(':id')
  @ApiOperation({ summary: 'Update User By Id' })
  @ApiResponse({
    status: 200,
    description: 'User Updated',
    type: UpdateUserDto,
  })
  
  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Bad Request', status: 400 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto
  ) {
    return this.usersService.update(+id, updateUserDto);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Delete(':id')
  @ApiOperation({ summary: 'Delete User By Id' })
  @ApiResponse({ status: 200, description: 'User Deleted' })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  remove(@Param('id') id: string, @UserOrganization() userOrganization: UserOrganizations) {
    return this.usersService.remove(+id, userOrganization.id);
  }
}
