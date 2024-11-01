import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { ApiTags } from '@nestjs/swagger';
import { User } from 'src/decorators/user.decorator';
import { Users } from '../home/redacted/user.entity';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from './entities/organization.entity';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';

@ApiTags('organization')
@Controller('organization')
// @UseGuards(AuthGuard)
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_ADMIN ])
  @Get('users-and-invites')
  getAllOrganizationUsersAndInvites(@Organization() organization:Organizations) {
    return this.organizationService.getAllOrganizationUsersAndInvites(organization.id)
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get()
  findAll(@Organization() organization:Organizations){
    return this.organizationService.findAll([organization.id]);
  }
  
  @Get('stats') 
  async getOrganizationStats(
    @UserOrganizationsPermissions() userOrganizationIds:number[]
    
  ) {
    return this.organizationService.getOrganizationStats( userOrganizationIds );
  }
  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organizationService.findOne(+id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @User() user:Users
  ) {
    return this.organizationService.update(+id, updateOrganizationDto, user.id);
  }

  @Role([ Roles.SUPER_USER ])
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organizationService.remove(+id);
  }
}
