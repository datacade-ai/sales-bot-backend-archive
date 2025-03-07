import { Controller, Post, Body, BadRequestException, UsePipes, Get, Query, Param } from '@nestjs/common';
import { ContentService } from './content.service';
import { CreateContentRequest } from './dto/create-content-request.dto';
import { AiCommunicationsService } from './ai-communications.service';
import { GenerateSampleDto } from './dto/generate-sample.dto';
import { SkipPermission } from 'src/guards/skip.decorator';
import { HandleErrorBody } from './dto/handle-error.dto';
import { ValidationPipe } from '@nestjs/common';
import { SkipOrganization } from 'src/guards/skip.decorator';
import { SkipAuth } from 'src/guards/skip.decorator';
import { Role } from 'src/guards/role.decorator';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { ToneService } from './service/tone.service';
import { PersonalityService } from './service/personality.service';
import { LanguageService } from './service/language.service';
import { PaginateQuery } from 'nestjs-paginate';
import { UserOrganizationsPermissions } from 'src/common/decorators/permission.decorator';
import { FindLeadsRequestDto } from '../lead-management/lead-providers/dto/ocean-search-params.dto';
import { UpdateContentDto } from './dto/update-content.dto';

@Controller('content')
export class ContentController {
    constructor(
        private readonly contentService: ContentService, 
        private readonly aiCommunicationsService: AiCommunicationsService,
        private readonly toneService: ToneService,
        private readonly personalityService: PersonalityService,
        private readonly languageService: LanguageService
    ){}

    @Post('ai')
    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    async createContent(@Body() content: CreateContentRequest){
        await this.contentService.createBulkContent(content);
        return {
            message: "Content created successfully"
        }
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Post('generate-sample')
    generateSampleContent(@Body() content: GenerateSampleDto){
        return this.aiCommunicationsService.generateSampleContent(content);
    }

    @SkipAuth()
    @SkipOrganization()
    @SkipPermission()
    @UsePipes(new ValidationPipe({ transform: true }))
    @Post('ai/error')
    async handleError(@Body() error: HandleErrorBody) {
        try {
            await this.aiCommunicationsService.handleError(error);
            return {
                message: "Error handled successfully"
            }
        } catch (error) {
            if (error instanceof Error) {
                throw new BadRequestException(error.message);
            } else {
                throw new BadRequestException(error);
            }
        }
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('tones')
    async getTones() {
        return this.toneService.getAllTonesTypes();
    }
    
    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('personalities')
    async getPersonalites() {
        return this.personalityService.getAllPersonalities();
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('languages')
    async getLanguages() {
        return this.languageService.getAllLanguages();
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Get('pending-content')
    async getPendingContent(
        @UserOrganizationsPermissions() userOrganizationIds: number[],
        @Query() query: PaginateQuery & { campaignId: number }
    ) {
        return this.contentService.getPendingContentByUserOrganizationIds(userOrganizationIds, query);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Post('search-sample-leads')
    async searchSampleLeads(@Body() payload: FindLeadsRequestDto){
        return this.aiCommunicationsService.searchSampleLeads(payload);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Post('rewrite-email/:organizationLeadId')
    async rewriteEmail(@Param("organizationLeadId") organizationLeadId: number){
        return this.aiCommunicationsService.rewriteEmail(organizationLeadId);
    }

    @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
    @Post('update-content')
    async updateContent(@Body() updateContentDto: UpdateContentDto){
        return this.contentService.updateContent(updateContentDto);
    }
}
