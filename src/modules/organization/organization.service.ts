import { Injectable, forwardRef } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organizations } from './entities/organization.entity';
import { In, Repository, UpdateResult } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Inject } from '@nestjs/common';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { OrganizationStatsDto } from './dto/organization-stats.dto';
import { LeadStatus } from '../lead-management/enum/lead-status.enum';
import { UserInviteService } from '../home/redacted/user-invite.service';
import { OrganizationUsersAndInviteDto } from './dto/organization-users-and-invite.dto';
import { CustomQueryRunner } from 'src/db-transaction-manager/queryRunner.service';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organizations)
    private organizationRepository: Repository<Organizations>,

    @Inject(forwardRef(() => UserOrganizationService))
    private userOrganizationService: UserOrganizationService,

    private readonly userInviteService: UserInviteService,
  ) {}


  async createOrganization(queryRunner:CustomQueryRunner, createOrganizationDto:CreateOrganizationDto, userId:number ){
    const organization = this.organizationRepository.create({...createOrganizationDto, currentOwner:userId });
    return queryRunner.create<Organizations>(Organizations,organization)
  }

  async findAll(organizationIds:number[]) {
    const organizations: Organizations[] =
      await this.organizationRepository.find({ where: { id:In(organizationIds),isDeleted: false } });
    return organizations;
  }

  async findOne(id: number) {
    const organization: Organizations =
      await this.organizationRepository.findOne({
        where: { id: id, isDeleted: false },
      });
    return organization;
  }

  async update(
    id: number,
    updateOrganizationDto: UpdateOrganizationDto,
    userId: number,
  ) {
    const updatedOrganization: UpdateResult =
      await this.organizationRepository.update(id, {
        ...updateOrganizationDto,
        updatedBy: userId,
      });
    this.organizationRepository.save(updateOrganizationDto);
    return updatedOrganization;
  }

  async remove(id: number) {
    await this.organizationRepository.update(id, { isDeleted: true });
    return { message: 'Organization deleted successfully' };
  }

  async getOrganizationStats( userOrganizationIds:number[] ): Promise<OrganizationStatsDto> {
    console.log("userOrganizationIds->",userOrganizationIds);

    const stats = await this.organizationRepository
      .createQueryBuilder('org')
      .innerJoin('org.users', 'userOrg','userOrg.isDeleted = false and userOrg.id IN (:...userOrganizationIds)',{ userOrganizationIds })
      .innerJoin('userOrg.campaigns', 'campaigns','campaigns.isDeleted = false')
      .leftJoin('campaigns.organizationLeads', 'orgLead','orgLead.isDeleted = false ')
      .where('org.isDeleted = false')
      .select([
        'COUNT(DISTINCT CASE WHEN campaigns.isActive = true and campaigns.isCurrent = true THEN campaigns.id END) as campaignsCount',
        'COUNT(DISTINCT orgLead.leadId) as uniqueLeadsCount',
        'COUNT(DISTINCT CASE WHEN orgLead.lastContactedAt IS NOT NULL THEN orgLead.leadId END) as contactedLeadsCount',
        'COUNT(DISTINCT CASE WHEN orgLead.leadStatus = :repliedStatus THEN orgLead.leadId END) as repliedLeadsCount'
      ])
      .setParameter('repliedStatus', LeadStatus.REPLIED)
      .getRawOne();

    return {
      campaignscount: parseInt(stats.campaignscount) || 0,
      uniqueleadscount: parseInt(stats.uniqueleadscount) || 0,
      contactedleadscount: parseInt(stats.contactedleadscount) || 0,
      repliedleadscount: parseInt(stats.repliedleadscount) || 0
    };
  }

  async getAllOrganizationUsersAndInvites(organizationId: number){
    const userOrganizations = await this.userOrganizationService.getAllOrganizationUsers( organizationId );
    const invites = await this.userInviteService.findUserInvitesByOrganizationId(organizationId)

    const usersDto = userOrganizations.map((userOrganization)=>{
      const { user: { name,email }, role: { name:roleName } ,id,isDeleted } = userOrganization
      const userOrganizationDto:OrganizationUsersAndInviteDto = {
        id,
        name,
        email,
        role:roleName,
        isDeleted
      }
      return userOrganizationDto
    })

    const invitesDto = invites.map((invite)=>{
      const { email,firstName,id } = invite
      const inviteDto:OrganizationUsersAndInviteDto = {
        id,
        name:firstName,
        email,
        role:"invited",
        isDeleted:false
      }
      return inviteDto
    })

    return [...usersDto, ...invitesDto]
  }
}
