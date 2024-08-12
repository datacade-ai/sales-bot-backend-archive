import { Controller, Post, Body, Get, Param, Put, Delete, Query, Req, Inject } from '@nestjs/common';
import { CampaignService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaigns.dto';
import { CreateCampaignEmailDto } from './dto/create-campaign-email.dto';
import { UpdateCampaignStatusDto } from './dto/update-campaign-status.dto';
import { SkipAuth,SkipOrganization,SkipPermission } from 'src/guards/skip.decorator';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { Request } from 'express';
import { UserOrganizationService } from '../roles/userOrganization.service';

@Controller('campaigns')
export class CampaignController {
    constructor(
        private readonly campaignService: CampaignService,

        @Inject(UserOrganizationService)
        private userOrganisationService: UserOrganizationService,
    ) {}

    @Post()
    async create(@Req() req: Request, @Body() createCampaignDto: CreateCampaignDto): Promise<any> {
        const user = req.user as PayloadDto;
        const userOrgranization = await this.userOrganisationService.findOne(user.organizationIds[0],user.id);
        return this.campaignService.createCampaign(userOrgranization.id, createCampaignDto);
    }

    @Get()
    async findAll(@Req() req: Request, @Query('page') page: number = 1, @Query('limit') limit: number = 10): Promise<any> {
        const user = req.user as PayloadDto;
        const userOrgranization = await this.userOrganisationService.findOne(user.organizationIds[0],user.id);
        return this.campaignService.getAllCampaigns(userOrgranization.id, page, limit);
    }

    @Get(':id')
    async getCampaignById(@Param('id') id: string): Promise<any> {
        const campaignId = parseInt(id, 10);
        return this.campaignService.getCampaignById(campaignId);
    }

    @Post('/duplicate/:id')
    async duplicateCampaignById(@Req() req:Request,@Param('id') id: string): Promise<any> {
        const campaignId = parseInt(id, 10);
        const user = req.user as PayloadDto;
        const organization = user.userOrganizationIds[0];
        return this.campaignService.duplicateCampaign(organization,campaignId)
    }
    
    @Put(':id')
    async updateCampaignById(@Req() req:Request,@Param('id') id: string,@Body() createCampaignDto: CreateCampaignDto): Promise<any> {
        const campaignId = parseInt(id, 10);
        const user = req.user as PayloadDto;
        const userOrganizationId = user.userOrganizationIds[0];
        return this.campaignService.updateCampaign(userOrganizationId,campaignId, createCampaignDto)
    }

    @Put('/status/:id')
    async updateCampaignStatusById(@Param('id') id: string,@Body() body: UpdateCampaignStatusDto): Promise<any> {
        const campaignId = parseInt(id, 10);
        return this.campaignService.updateCampaignById(campaignId, body)
    }

    @Post('/email')
    async sendCampaignEmail(@Body() body: any): Promise<any> {
        return this.campaignService.sendCampaignEmail(body)
    }

    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    @Post('/email_data')
    async saveCampaignEmailData(@Body() body: any): Promise<any> {
        return this.campaignService.saveCampaignEmailData(body)
    }

    @Delete(':id')
    async deleteCampaign(@Param('id') id): Promise<any> {
        return this.campaignService.deleteCampaignbyId(id)
    }

    @Get('/emails/pending')
    async getPendingEmail(@Req() req:Request,@Query('campaign_id') campaignId?: string, @Query('page') page: number = 1,
    @Query('limit') limit: number = 10): Promise<any> {
        const user = req.user as PayloadDto;
        const userOrganizationId = user.userOrganizationIds[0];
        return this.campaignService.fetchPendingEmail(userOrganizationId,parseInt(campaignId), page, limit);
    }

    @Put('/emails/status/:campaign_id')
    async updateCampaignEmailById(@Param('campaign_id') campaign_id: string,@Body() createCampaignDto: CreateCampaignDto): Promise<any> {
        const campaignId = parseInt(campaign_id, 10);
        return this.campaignService.updateCampaignEmail(campaignId, createCampaignDto)
    }

    @Get('/email-leads/pending')
    async getPendingEmailLeads(@Query('campaign_id') campaignId?: string, @Query('page') page: number = 1,
        @Query('limit') limit: number = 10
    ): Promise<any> {
        return this.campaignService.fetchCampaignEmailLeads(parseInt(campaignId), page, limit);
    }
    
    
    @Post('/emails/rewrite')
    async saveEmailRewrite(@Body() body: any): Promise<any> {
        return this.campaignService.emailRewrite(body);
        
    }
    
    
    @Post('/emails/change-lead')
    async saveEmailLead(@Body() body: any): Promise<any> {
        return this.campaignService.changeCampaignLeads(body);
    }
    
}
