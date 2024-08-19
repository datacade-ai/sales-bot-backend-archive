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
import { AuthGuard } from 'src/guards/auth.guard';
import { Request } from 'express';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ApiTags } from '@nestjs/swagger';
import { OrganizationPayloadDto } from 'src/modules/roles/dto/organization-payload.dto';
import { Organization } from './entities/organization.entity';
import { SkipOrganization, SkipPermission } from 'src/guards/skip.decorator';
import { Context } from 'src/common/decorators/context';
import { AppContext } from 'src/common/interfaces/context';

@ApiTags('organization')
@Controller('organization')
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @SkipOrganization()
  @SkipPermission()
  @Post()
  create(
    @Body() createOrganizationDto: CreateOrganizationDto,
    @Req() req: Request,
  ) {
    const user = req['user'] as PayloadDto; 
    return this.organizationService.create(createOrganizationDto, user.id);
  }

  @Get()
  findAll(@Req() req: Request){
    const users = req["user"] as PayloadDto;
    const organizations = users.organizationIds.map((org) => org.id)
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
    @Req() req: Request,
  ) {
    const user: PayloadDto = req['user'] as PayloadDto;
    return this.organizationService.update(+id, updateOrganizationDto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organizationService.remove(+id);
  }
}
