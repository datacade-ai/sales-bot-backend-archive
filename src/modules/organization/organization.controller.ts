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
import { UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ApiTags } from '@nestjs/swagger';
import { OrganizationPayloadDto } from 'src/modules/roles/dto/organization-payload.dto';

@ApiTags('organization')
@Controller('organization')
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @UseGuards(AuthGuard)
  @Post()
  create(
    @Body() createOrganizationDto: CreateOrganizationDto,
    @Req() req: Request,
  ) {
    const user: PayloadDto = req['user'] as PayloadDto;
    return this.organizationService.create(createOrganizationDto, user);
  }

  @UseGuards(AuthGuard)
  @Get()
  findAll(@Req() req: Request):OrganizationPayloadDto[]{
    return req["user"]["organizations"] 
  }

  @UseGuards(AuthGuard)
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.organizationService.findOne(+id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @Req() req: Request,
  ) {
    const user: PayloadDto = req['user'] as PayloadDto;
    return this.organizationService.update(+id, updateOrganizationDto, user);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.organizationService.remove(+id);
  }
}
