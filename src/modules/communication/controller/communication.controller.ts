import { Controller, Get,Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CommunicationService } from '../service/communication.service';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";
import { PaginationDto } from '../dto/pagination.dto';

@ApiTags('Communication')
@Controller('communication')
export class CommunicationController {
  constructor(private readonly communicationService: CommunicationService) {}

  @Role([Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get("inbox")
  async getInboxCommunications(@UserOrganizationsPermissions() userOrganizationPermissions: number[],@Query() query:PaginationDto){
    console.log(userOrganizationPermissions)
    return this.communicationService.getInboxCommunicationsByUserOrganizationIds(userOrganizationPermissions,query);
  }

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
