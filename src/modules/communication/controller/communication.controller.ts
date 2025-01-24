import { Controller, Get,Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CommunicationService } from '../service/communication.service';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';

@ApiTags('Communication')
@Controller('communication')
export class CommunicationController {
  constructor(private readonly communicationService: CommunicationService) {}

  @Get(':organizationLeadId')
  @ApiOperation({ summary: 'Get all communications' })
  @ApiResponse({ status: 200, description: 'Returns all communications' })
  async getAllCommunications(
    @Param('organizationLeadId', ParseIntPipe) organizationLeadId: number,
    @UserOrganizationsPermissions() userOrganizationPermissions: number[]
) {
    return this.communicationService.getOrganizationLeadCommunications(organizationLeadId, userOrganizationPermissions);
  }
}
