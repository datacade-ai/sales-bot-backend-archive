import { Controller, Post, Body, Get, Param, Put } from '@nestjs/common';
import { CampaignService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaigns.dto';


@Controller('campaigns')
export class CampaignController {
    constructor(private readonly campaignService: CampaignService) {}

   

    @Post()
    async create(@Body() createCampaignDto: CreateCampaignDto): Promise<any> {

        return this.campaignService.createCampaign(createCampaignDto);
    }

    @Get()
    async findAll(): Promise<any> {
        return this.campaignService.getAllCampaigns();
    }

    @Get(':id')
    async getCampaignById(@Param('id') id: string): Promise<any> {
        const campaignId = parseInt(id, 10);
        return this.campaignService.getCampaignById(campaignId);
    }

    @Post('/duplicate/:id')
    async duplicateCampaignById(@Param('id') id: string): Promise<any> {
        console.log("here")
        const campaignId = parseInt(id, 10);
        console.log(campaignId,"campaignID")
        return this.campaignService.duplicateCampaign(campaignId)
    }
    
    @Put(':id')
    async updateCampaignById(@Param('id') id: string,@Body() createCampaignDto: CreateCampaignDto): Promise<any> {
        const campaignId = parseInt(id, 10);
        return this.campaignService.updateCampaign(campaignId, createCampaignDto)
    }

    @Put('/status/:id')
    async updateCampaignStatusById(@Param('id') id: string,@Body() body: any): Promise<any> {
        const campaignId = parseInt(id, 10);
        return this.campaignService.updateCampaignById(campaignId, body)
    }

    @Post('/email')
    async sendCampaignEmail(@Body() body: any): Promise<any> {
        return this.campaignService.sendCampaignEmail(body)
    }


    @Post('/email_data')
    async saveCampaignEmailData(@Body() body: any): Promise<any> {
        return this.campaignService.saveCampaignEmailData(body)
    }
}
