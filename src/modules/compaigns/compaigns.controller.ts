import { Controller, Post, Body, Get } from '@nestjs/common';
import { CampaignService } from './compaigns.service';
import { CreateCampaignDto } from './dto/create-compaigns.dto';

@Controller('campaigns')
export class CampaignController {
    constructor(private readonly campaignService: CampaignService) {}

    @Post()
    async create(@Body() createCampaignDto: CreateCampaignDto): Promise<any> {

        console.log("request agau ", createCampaignDto)
        return this.campaignService.createCampaign(createCampaignDto);
    }

    @Get()
    async findAll(): Promise<any> {
        return this.campaignService.getAllCampaigns();
    }
}
