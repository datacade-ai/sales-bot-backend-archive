import {
  Controller,
  Get,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ApolloService } from './apollo.service';
import { GetCompaniesCountDto } from './dto/get_companies_count.dto';

@ApiTags('common')
@Controller('common')
export class CommonController {
  constructor(private readonly apolloService: ApolloService) {}

  @Get('count')
  getCompaniesCount(@Query() params: GetCompaniesCountDto) {
    return this.apolloService.getNumberOfCompanies(params);
  }
}
