import { Controller, Post, Body, Get } from '@nestjs/common';
import { CampaignService } from './compaigns.service';
import { CreateCampaignDto } from './dto/create-compaigns.dto';

@Controller('campaigns')
export class CampaignController {
    constructor(private readonly campaignService: CampaignService) {}

    @Post()
    async create(@Body() createCampaignDto: CreateCampaignDto): Promise<any> {
        try {
            console.log("request agai ", createCampaignDto)
            return await this.campaignService.createCampaign(createCampaignDto);
        } catch(err) {
            console.log(err,"err")
        }
    }

    @Get()
    async findAll(): Promise<any> {
        return this.campaignService.getAllCampaigns();
    }
}
