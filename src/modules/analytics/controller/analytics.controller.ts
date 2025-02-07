import { Controller, Get, Query, ValidationPipe } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from '../service/analytics.service';
import { GetAnalyticsDto } from '../dto/get-analytics.dto';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService:AnalyticsService) {}

  @Get('get-analytics')
  async getAnalytics(
    @UserOrganizationsPermissions() userOrganizationIds:number[],
    @Query(new ValidationPipe({transform:true})) getAnalyticsDto:GetAnalyticsDto){
    return this.analyticsService.getAnalytics(userOrganizationIds,getAnalyticsDto);
  } 
  
}
