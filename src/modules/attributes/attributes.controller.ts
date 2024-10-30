import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete
} from '@nestjs/common';
import { AttributesService } from './attributes.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { ApiTags,ApiResponse,ApiOperation } from '@nestjs/swagger'; 
import { User } from 'src/decorators/user.decorator';
import { Users } from '../home/redacted/user.entity';
import { Organization } from 'src/decorators/organization.decorator';
import { Organizations } from '../organization/entities/organization.entity';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';

@ApiTags('attributes')
@Controller('attributes')
export class AttributesController {
  constructor(private readonly attributesService: AttributesService) {}

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @ApiOperation({ summary: 'Create Attribute' })
  @ApiResponse({ status: 201, description: 'Attribute Created', type: CreateAttributeDto })
  @Post()
  create(@Body() createAttributeDto: CreateAttributeDto, @User() user:PayloadDto,) {
    return this.attributesService.create(createAttributeDto, user);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get()
  findAll() {
    return this.attributesService.findAll();
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @ApiOperation({ summary: 'Get Attribute By roleId'})
  @ApiResponse({ status: 200, description: 'Attribute Found'})
  @Get('/me')
  findOne(@User() user:Users,@Organization() organization:Organizations) {
    return this.attributesService.findOne(user.id,organization.id);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAttributeDto: UpdateAttributeDto,
  ) {
    return this.attributesService.update(+id, updateAttributeDto);
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.attributesService.remove(+id);
  }
}
