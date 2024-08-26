import { Controller, Post, Body, Req, Get } from "@nestjs/common";
import { CampaignsService } from "./campaigns.service";
import { Request } from "express";
import { PayloadDto } from "src/guards/dto/payload.dto";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { MainCampaignDto } from "./dto/main.dto";
import { mainModule } from "process";
import { ApiOperation, ApiTags } from "@nestjs/swagger";

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignController {
  constructor(
    private readonly campaignService:CampaignsService
  ) {}

  @Post()
  @ApiOperation({summary:'Create Campaign'})
  async createCampaign(@Req() req:Request,@Body() mainCampaignDto: MainCampaignDto) {
    const user = req.user as PayloadDto;
    return this.campaignService.initiateTransaction(user,mainCampaignDto);
  }

  @Get()
  async getCampaigns(@Req() req: Request) {
    const user = req.user as PayloadDto;
    const organization = user.organizationIds[0]
    return this.campaignService.getCampaignsForOrganization(organization.id)
  }

}