import { Body, Controller, Get, Inject, Post, Query, ValidationPipe } from "@nestjs/common";
import { MainResponseDto } from "./dto/response/mainResponse.dto";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { LeadTransaction } from "./lead-transaction/leadTransaction";
import { CampaignsV2Service } from "./campaignsv2.service";
import { LeadCreationRequestDto } from "./dto/response/lead-creation-request.dto";

@Controller('campaigns.ai')
export class CampaignAIController {
  constructor(
    @Inject(LeadTransaction)
    private readonly AiService: LeadTransaction,

    @Inject(CampaignsV2Service)
    private readonly campaignsService: CampaignsV2Service,
  ) {}


  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @Post("/v2")
  async createLead(@Body( new ValidationPipe({ transform: true })) body: LeadCreationRequestDto) {
    return this.AiService.StartTransactionV2(body);
  }

  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @Post()
  async EnrichedCampaigns(@Body() body: MainResponseDto) {
    return this.AiService.StartTransaction(body);
  }

  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @Get()
  async getCampaigns(@Query('campaignId') campaignId: number) {
    return this.campaignsService.getCampaignById(campaignId);
  }

  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @Get('finishedProcessing')
  async finishedProcessing(@Query('campaignId') campaignId: number) {
    if (!campaignId) {
      // return this.campaignsService.startProcess();
      console.log('campaignId is required');
    }
    return this.campaignsService.finishedProcessing(campaignId);
  }
}