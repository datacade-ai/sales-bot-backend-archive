import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  Query,
} from '@nestjs/common';
import { AttributesService } from './attributes.service';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
import { Request } from 'express';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from 'src/guards/auth.guard';
import { ApiTags,ApiResponse,ApiOperation } from '@nestjs/swagger'; 

@ApiTags('attributes')
@Controller('attributes')
export class AttributesController {
  constructor(private readonly attributesService: AttributesService) {}

  @ApiOperation({ summary: 'Create Attribute' })
  @ApiResponse({ status: 201, description: 'Attribute Created', type: CreateAttributeDto })
  @UseGuards(AuthGuard)
  @Post()
  create(@Body() createAttributeDto: CreateAttributeDto, @Req() req: Request) {
    const user = req['user'] as PayloadDto;
    return this.attributesService.create(createAttributeDto, user);
  }

  @Get()
  findAll() {
    return this.attributesService.findAll();
  }


  @ApiOperation({ summary: 'Get Attribute By roleId'})
  @ApiResponse({ status: 200, description: 'Attribute Found'})
  @UseGuards(AuthGuard)
  @Get()
  findOne(@Query("organizationId") organizationId: number,@Req() req: Request){
    const user = req['user'] as PayloadDto;
    return this.attributesService.findOne(user,organizationId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAttributeDto: UpdateAttributeDto,
  ) {
    return this.attributesService.update(+id, updateAttributeDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.attributesService.remove(+id);
  }
}
