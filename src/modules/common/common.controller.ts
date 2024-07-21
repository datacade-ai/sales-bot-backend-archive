import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { CommonService } from './common.service';
import { EstimatedLeadsDTO } from './dto/estimated_leads.dto';
import { AuthGuard } from 'src/guards/auth.guard';
import { ApiTags, ApiResponse, ApiOperation } from '@nestjs/swagger';
import { Req } from '@nestjs/common';
import { PayloadDto } from '../../guards/dto/payload.dto';
import { CaslGuard } from '../../guards/casl.guard/casl.guard.guard';
import { CheckPolicies } from 'src/modules/attributes/policy/policy.decorator';
import { UpdateUserPolicyHandler } from 'src/modules/attributes/policy/policy-handler.handlers';
import { Request } from 'express';
import { ApolloService } from './apollo.service';

@ApiTags('common')
@Controller('common')
export class CommonController {
  constructor(private readonly usersService: CommonService,private readonly apolloService: ApolloService) {}

  @Get('companies')
  @ApiOperation({ summary: 'Get Estimated Leads' })
  getCompaniesCount() {
    return this.apolloService.getNumberOfCompanies();
  }

}
