import { Body, Controller, Inject, Post } from "@nestjs/common";
import { MainResponseDto } from "./dto/response/mainResponse.dto";
import { CampaignsService } from "./campaigns.service";
import { SkipAuth, SkipOrganization, SkipPermission } from "src/guards/skip.decorator";
import { LeadTransaction } from "./lead-transaction/leadTransaction";

@Controller('campaigns.ai')
export class CampaignAIController {
  constructor(
    @Inject(LeadTransaction)
    private readonly AiService: LeadTransaction
  ) {}

  @SkipAuth()
  @SkipOrganization()
  @SkipPermission()
  @Post()
  async EnrichedCampaigns(@Body() body: MainResponseDto) {
    console.log(body);
    return this.AiService.StartTransaction(body);
  }
}