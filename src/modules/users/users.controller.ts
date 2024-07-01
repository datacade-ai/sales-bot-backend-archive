import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AuthGuard } from 'src/guards/auth.guard';
import { ApiTags, ApiResponse, ApiOperation } from '@nestjs/swagger';
import { Req } from '@nestjs/common';
import { PayloadDto } from '../../guards/dto/payload.dto';
import { CaslGuard } from '../../guards/casl.guard/casl.guard.guard';
import { CheckPolicies } from 'src/modules/attributes/policy/policy.decorator';
import { UpdateUserPolicyHandler } from 'src/modules/attributes/policy/policy-handler.handlers';
import { Request } from 'express';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @ApiOperation({ summary: 'Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: UserDto })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  create(@Body() createUserDto: UserDto) {
    return this.usersService.createUser(createUserDto as any);
  }

  @Post('admin')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Admin Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: UserDto })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  adminCreateUser(
    @Body() createUserDto: UserDto,
    @Req() req: Request,
    @Query("organizationId") organizationId: number,
  ) {
    const reqUser = req["user"] as PayloadDto;
    return this.usersService.adminCreateUser(createUserDto as any, reqUser, organizationId);
  }

  @UseGuards(AuthGuard, CaslGuard)
  @CheckPolicies(new UpdateUserPolicyHandler())
  @Get()
  @ApiOperation({ summary: 'Get All Users' })
  @ApiResponse({ status: 200, description: 'Users Found', type: [UserDto] })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  findAll(@Query("organizationId") organizationId: number){
    return this.usersService.findAll(organizationId);
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Get User By Id' })
  @ApiResponse({ status: 200, description: 'User Found', type: UserDto })
  @ApiResponse({ description: 'Not Found', status: 404 })
  findOne(@Param('id') id: string, @Query("organizationId") organizationId: number) {
    return this.usersService.findOne(+id, organizationId);
  }

  @UseGuards(AuthGuard)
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
    @Query("organizationId") organizationId: number,
  ) {
    return this.usersService.update(+id, updateUserDto, organizationId);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete User By Id' })
  @ApiResponse({ status: 200, description: 'User Deleted' })
  @ApiResponse({ description: 'Not Found', status: 404 })
  @ApiResponse({ description: 'Unauthorized', status: 401 })
  remove(@Param('id') id: string, @Query("organizationId") organizationId: number) {
    return this.usersService.remove(+id, organizationId);
  }
}
