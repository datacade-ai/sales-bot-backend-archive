import { Controller, Post, Body, Get, UsePipes, ValidationPipe, Param, BadRequestException } from "@nestjs/common";
import { MainCampaignDto } from "./dto/main.dto";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { UserOrganization } from "src/decorators/userOrganization.decorator";
import { UserOrganizations } from "../roles/entities/userOrganization.entity";
import { CampaignsV2Service } from "./campaignsv2.service";
import { Role } from "src/guards/role.decorator";
import { Roles } from "src/common/db/seeds/utils/enums";
import { UserOrganizationsPermissions } from "src/common/decorators/permission.decorator";
import { CampaignEditDto } from "./dto/campaign-edit.dto";
import { LeadUploadDto } from "./dto/lead-upload.dto";

@ApiTags('campaigns')
@Controller('campaigns')
export class CampaignController {
  constructor(
    private readonly campaignV2Service:CampaignsV2Service,
  ) {}

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post()
  @ApiOperation({summary:'Create Campaign'})
  @UsePipes(new ValidationPipe({ transform: true,whitelist:true,forbidNonWhitelisted:true }))
  async createCampaign(
    @UserOrganization() userOrganization:UserOrganizations,
    @Body() mainCampaignDto: MainCampaignDto,
    @UserOrganizationsPermissions() userOrganizationIds:number[]
  ) {
    console.log("Campaign created->",mainCampaignDto)
    return this.campaignV2Service.createCampaign(userOrganization.id,userOrganizationIds,mainCampaignDto)
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post("/upload-lead-list")
  @ApiOperation({summary:'Upload Lead List'})
  @UsePipes(new ValidationPipe({ transform: true }))
  async uploadLeadList(
    @UserOrganization() userOrganization:UserOrganizations,
    @Body() leadListDto: LeadUploadDto
  ) {
    await this.campaignV2Service.uploadLeadList( userOrganization.id, leadListDto )
    return {
      message: "Lead list uploaded successfully"
    }
  }


  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post("/edit")
  @ApiOperation({summary:'Edit Campaign'})
  @UsePipes(new ValidationPipe({ transform: true }))
  async editCampaign(
    @UserOrganizationsPermissions() userOrganizationIds:number[],
    @Body() mainCampaignDto: CampaignEditDto
  ) {
    try {
      const response = await this.campaignV2Service.editCampaign(userOrganizationIds,mainCampaignDto)
      return response
    } catch (error) {
      throw new BadRequestException(error)
    }
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get("/organization-stats")
  async getOrganizationStats(
    @UserOrganizationsPermissions() userOrganizationIds:number[],
  ) {
    return this.campaignV2Service.getCampaignStatistics( userOrganizationIds )
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get("/dropdown")
  async getCampaignDropdown(
    @UserOrganizationsPermissions() userOrganizationIds:number[],
  ) {
    return this.campaignV2Service.getCampaignDropdown( userOrganizationIds )
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get("/:campaignId")
  async getCampaignDetailsById(
    @Param("campaignId") campaignId:number
  ) {
    return this.campaignV2Service.getCampaignDetailsById(campaignId)
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get()
  async getCampaigns(@UserOrganizationsPermissions() userOrganizationIds:number[] ) {
    return this.campaignV2Service.getCampaignsForOrganization( userOrganizationIds )
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Get("/parent-stats/:parentId")
  async getParentCampaigns(
    @UserOrganizationsPermissions() userOrganizationIds:number[],
    @Param("parentId") parentId:number
  ) {
    return this.campaignV2Service.getCampaignStatistics( userOrganizationIds, parentId )
  }

  @Role([ Roles.SUPER_USER, Roles.ORGANIZATION_OWNER, Roles.ORGANIZATION_MEMBER, Roles.ORGANIZATION_ADMIN ])
  @Post("/change-status/:campaignId")
  async changeCampaignStatus(
    @Param("campaignId") campaignId:number,
    @Body("isActive") isActive:boolean,
    @UserOrganizationsPermissions() userOrganizationIds:number[]
  ) {
    return this.campaignV2Service.activateDeactivateCampaign(campaignId,isActive,userOrganizationIds)
  }
}
