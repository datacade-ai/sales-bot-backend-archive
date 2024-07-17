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

  @Get()
  @ApiOperation({ summary: 'Create User' })
  @ApiResponse({ status: 201, description: 'User Created', type: EstimatedLeadsDTO })
  @ApiResponse({ status: 400, description: 'Bad Request' })
  create(@Body() estimatedLeadsDTO: EstimatedLeadsDTO) {
    console.log("here")
    const apiKey = 'REDACTED';
    let searchParams = 'aaa';
    return this.apolloService.searchCompanies(apiKey, searchParams);
  }

}
