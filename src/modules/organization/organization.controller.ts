import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UsePipes,
  ValidationPipe
} from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { ApiTags } from '@nestjs/swagger';
import { SkipAuth, SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { User } from 'src/decorators/user.decorator';
import { Users } from '../home/redacted/user.entity';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from './entities/organization.entity';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';

@ApiTags('organization')
@Controller('organization')
// @UseGuards(AuthGuard)
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @SkipOrganization()
  @SkipPermission()
  @SkipAuth()
  @UsePipes(new ValidationPipe({ transform: true }))
  @Post()
  create(
    @Body() createOrganizationDto: CreateOrganizationDto
  ) {
    return this.organizationService.create(createOrganizationDto);
  }

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER])
  @Get('users-and-invites')
  getAllOrganizationUsersAndInvites(@Organization() organization:Organizations) {
    return this.organizationService.getAllOrganizationUsersAndInvites(organization.id)
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER ])
  @Get()
  findAll(@Organization() organization:Organizations){
    return this.organizationService.findAll([organization.id]);
  }
  
  @Get('stats') 
  async getOrganizationStats(@Organization() organization:Organizations) {
    return this.organizationService.getOrganizationStats(organization.id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER ])
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organizationService.findOne(+id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER ])
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @User() user:Users
  ) {
    return this.organizationService.update(+id, updateOrganizationDto, user.id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER ])
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organizationService.remove(+id);
  }
}
