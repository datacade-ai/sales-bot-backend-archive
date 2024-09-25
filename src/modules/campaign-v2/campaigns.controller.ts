import { Controller, Post, Body, Req, Get, UsePipes, ValidationPipe } from "@nestjs/common";
import { CampaignsService } from "./campaigns.service";
import { MainCampaignDto } from "./dto/main.dto";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { UserOrganization } from "src/decorators/userOrganization.decorator";
import { UserOrganizations } from "../roles/entities/userOrganization.entity";
import { CampaignsV2Service } from "./campaignsv2.service";

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignController {
  constructor(
    private readonly campaignService:CampaignsService,
    private readonly campaignV2Service:CampaignsV2Service,
  ) {}

  @Post()
  @ApiOperation({summary:'Create Campaign'})
  @UsePipes(new ValidationPipe({ transform: true }))
  async createCampaign(
    @UserOrganization() userOrganization:UserOrganizations,
    @Body() mainCampaignDto: MainCampaignDto
  ) {
    mainCampaignDto.campaign.userOrganization = userOrganization;
    await this.campaignV2Service.createCampaign(mainCampaignDto)
    return {message:'Campaign created successfully'}
  }

  @Get()
  async getCampaigns(@UserOrganization() userOrganization:UserOrganizations) {
    return this.campaignV2Service.getCampaignsForOrganization(userOrganization.id)
  }

}