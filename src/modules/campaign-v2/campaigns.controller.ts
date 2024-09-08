import { Controller, Post, Body, Req, Get } from "@nestjs/common";
import { CampaignsService } from "./campaigns.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { MainCampaignDto } from "./dto/main.dto";
import { mainModule } from "process";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { User } from "src/decorators/user.decorator";
@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignController {
  constructor(
    private readonly campaignService:CampaignsService
  ) {}

  @Post()
  @ApiOperation({summary:'Create Campaign'})
  async createCampaign(@User() user:PayloadDto,@Body() mainCampaignDto: MainCampaignDto) {
    return this.campaignService.initiateTransaction(user,mainCampaignDto);
  }

  @Get()
  async getCampaigns(@User() user:PayloadDto) {
    const organization = user.organizationIds[0]
    return this.campaignService.getCampaignsForOrganization(organization.id)
  }

}