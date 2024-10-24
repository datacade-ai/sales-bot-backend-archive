import { ForbiddenException, Injectable, forwardRef } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organizations } from './entities/organization.entity';
import { In, Repository, UpdateResult } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Inject } from '@nestjs/common';
import { CreateRoleDto } from 'src/modules/roles/dto/create-role.dto';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { OrganizationStatsDto } from './dto/organization-stats.dto';
import { LeadStatus } from '../lead-management/enum/lead-status.enum';
import { UserInviteService } from '../home/redacted/user-invite.service';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { OrganizationUsersAndInviteDto } from './dto/organization-users-and-invite.dto';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organizations)
    private organizationRepository: Repository<Organizations>,

    @Inject(forwardRef(() => UserOrganizationService))
    private userOrganizationService: UserOrganizationService,

    private readonly userInviteService: UserInviteService,
  ) {}

  async create(
    createOrganizationDto: Partial<CreateOrganizationDto>
  ) {
    const { userId , inviteToken } = createOrganizationDto;

    const userInvite = await this.userInviteService.findUserInviteByWhereClause({ inviteToken });

    if(!userInvite){
      throw new ForbiddenException('User invite does not exist');
    }

    const { role } = userInvite;

    if ( userInvite.role.name !== Roles.ORGANIZATION_OWNER) {
      throw new ForbiddenException('User invite does not have role to create organization');
    }
    
    const existingOrg = await this.organizationRepository.findOne({ where: [
      { createdBy: userId },
      { currentOwner: userId}
    ] })

    if (existingOrg) {
      throw new ForbiddenException('User already has an organization');
    }

    const organizationEntity: Organizations = this.organizationRepository.create(
      createOrganizationDto as CreateOrganizationDto,
    );
    const organizationPresisted = await this.organizationRepository.save({
      ...organizationEntity,
      createdBy: userId,
      currentOwner: userId,
    });

    const assignOrganizationPayload:CreateRoleDto = {
      organizationId: organizationPresisted.id,
      userId: userId,
      roleId: role.id
    };

    await this.userOrganizationService.create(assignOrganizationPayload, userId);

    await this.userInviteService.removeUserInviteByInviteToken(inviteToken);
    return organizationPresisted;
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

  async getOrganizationStats(organizationId: number): Promise<OrganizationStatsDto> {
    const stats = await this.organizationRepository
      .createQueryBuilder('org')
      .leftJoin('org.users', 'userOrg','userOrg.isDeleted = false')
      .leftJoin('userOrg.campaigns', 'campaigns','campaigns.isDeleted = false and campaigns.isActive = true')
      .leftJoin('campaigns.organizationLeads', 'orgLead','orgLead.isDeleted = false ')
      .where('org.id = :organizationId', { organizationId } 
        
      )
      .andWhere('org.isDeleted = false')
      .select([
        'COUNT(DISTINCT campaigns.id) as campaignsCount',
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
      const { user: { name,email }, role: { name:roleName } } = userOrganization
      const userOrganizationDto:OrganizationUsersAndInviteDto = {
        name,
        email,
        role:roleName
      }
      return userOrganizationDto
    })

    const invitesDto = invites.map((invite)=>{
      const { email,firstName } = invite
      const inviteDto:OrganizationUsersAndInviteDto = {
        name:firstName,
        email,
        role:"invited"
      }
      return inviteDto
    })

    return [...usersDto, ...invitesDto]
  }
}
