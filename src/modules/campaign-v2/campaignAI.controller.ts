import { Controller, Get, Inject, Query } from "@nestjs/common";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { CampaignsV2Service } from "./campaignsv2.service";

@Controller('campaigns.ai')
export class CampaignAIController {
  constructor(

    @Inject(CampaignsV2Service)
    private readonly campaignsService: CampaignsV2Service,
  ) {}


  // @SkipAuth()
  // @SkipOrganization()
  // @SkipPermission()
  // @Post("/v2")
  // async createLead(@Body( new ValidationPipe({ transform: true })) body: LeadCreationRequestDto) {
  //   return this.AiService.StartTransactionV2(body);
  // }

  // @SkipAuth()
  // @SkipOrganization()
  // @SkipPermission()
  // @Post()
  // async EnrichedCampaigns(@Body() body: MainResponseDto) {
  //   return this.AiService.StartTransaction(body);
  // }

  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @Get()
  async getCampaigns(@Query('campaignId') campaignId: number) {
    return this.campaignsService.getCampaignById(campaignId);
  }
}