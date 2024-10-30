import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApolloService } from './apollo.service';
import { GetCompaniesCountDto } from './dto/get_companies_count.dto';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';

@ApiTags('common')
@Controller('common')
export class CommonController {
  constructor(private readonly apolloService: ApolloService) {}

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER,Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get('count')
  getCompaniesCount(@Query() params: GetCompaniesCountDto) {
    return this.apolloService.getNumberOfCompanies(params);
  }
}
