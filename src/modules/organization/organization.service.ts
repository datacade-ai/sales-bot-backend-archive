import { ForbiddenException, Injectable, forwardRef } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organizations } from './entities/organization.entity';
import { In, Repository, UpdateResult } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Inject } from '@nestjs/common';
import { RoleService } from 'src/modules/roles/role.service';
import { CreateRoleDto } from 'src/modules/roles/dto/create-role.dto';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { Roles } from 'src/seed/roles.enum';
import { OrganizationStatsDto } from './dto/organization-stats.dto';
import { LeadStatus } from '../lead-management/enum/lead-status.enum';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organizations)
    private organizationRepository: Repository<Organizations>,

    @Inject(forwardRef(() => RoleService))
    private rolesService: RoleService,

    @Inject(forwardRef(() => UserOrganizationService))
    private userOrganizationService: UserOrganizationService,

  ) {}

  async create(
    createOrganizationDto: Partial<CreateOrganizationDto>,
    userId: number,
  ) {
    
    const role = await this.rolesService.getRoleByName(Roles.ORGANIZATION_OWNER);

    if (!role) {
      throw new ForbiddenException('Role not found');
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
}
