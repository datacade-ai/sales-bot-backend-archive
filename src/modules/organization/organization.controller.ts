import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete
} from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { ApiTags } from '@nestjs/swagger';
import { SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { User } from 'src/decorators/user.decorator';
import { Users } from '../home/redacted/user.entity';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from './entities/organization.entity';

@ApiTags('organization')
@Controller('organization')
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @SkipOrganization()
  @SkipPermission()
  @Post()
  create(
    @Body() createOrganizationDto: CreateOrganizationDto,
    @User() user:Users
  ) {
    return this.organizationService.create(createOrganizationDto, user.id);
  }

  @Get()
  findAll(@Organization() organization:Organizations){
    return this.organizationService.findAll([organization.id]);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organizationService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @User() user:Users
  ) {
    return this.organizationService.update(+id, updateOrganizationDto, user.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organizationService.remove(+id);
  }
}
