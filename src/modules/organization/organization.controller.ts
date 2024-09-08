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
import { OrganizationService } from './organization.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Request } from 'express';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ApiTags } from '@nestjs/swagger';
import { SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from './entities/organization.entity';
import { User } from 'src/decorators/user.decorator';

@ApiTags('organization')
@Controller('organization')
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @SkipOrganization()
  @SkipPermission()
  @Post()
  create(
    @Body() createOrganizationDto: CreateOrganizationDto,
    @User() user:PayloadDto
  ) {
    return this.organizationService.create(createOrganizationDto, user.id);
  }

  @Get()
  findAll(@User() user:PayloadDto){
    const organizations = user.organizationIds.map((org) => org.id)
    return this.organizationService.findAll(organizations);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organizationService.findOne(+id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @User() user:PayloadDto
  ) {
    return this.organizationService.update(+id, updateOrganizationDto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organizationService.remove(+id);
  }
}
