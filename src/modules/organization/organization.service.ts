import { ForbiddenException, Injectable, forwardRef } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { UpdateOrganizationDto } from './dto/update-organization.dto';
import { Organization } from './entities/organization.entity';
import { In, Repository, UpdateResult } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { Inject } from '@nestjs/common';
import { RoleService } from 'src/modules/roles/role.service';
import { CreateRoleDto } from 'src/modules/roles/dto/create-role.dto';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { Roles } from 'src/seed/roles.enum';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organization)
    private organizationRepository: Repository<Organization>,

    @Inject(forwardRef(() => RoleService))
    private rolesService: RoleService,

    @Inject(forwardRef(() => UserOrganizationService))
    private userOrganizationService: UserOrganizationService,

  ) {}

  async create(
    createOrganizationDto: Partial<CreateOrganizationDto>,
    user: PayloadDto,
  ) {
    
    const role = await this.rolesService.getRoleByName(Roles.ORGANIZATION_OWNER);

    const existingOrg = await this.organizationRepository.findOne({ where: [
      { createdBy: user.id },
      {currentOwner: user.id}
    ] })

    if (existingOrg) {
      throw new ForbiddenException('User already has an organization');
    }

    const organizationEntity: Organization = this.organizationRepository.create(
      createOrganizationDto as CreateOrganizationDto,
    );
    const organizationPresisted = await this.organizationRepository.save({
      ...organizationEntity,
      createdBy: user.id,
      currentOwner: user.id,
    });

    const assignOrganizationPayload:CreateRoleDto = {
      organizationId: organizationPresisted.id,
      userId: user.id,
      roleId: role.id
    };

    const linkUserOrganization = await this.userOrganizationService.create(assignOrganizationPayload, user);

    return organizationPresisted;
  }

  async findAll(organizationIds:number[]) {
    const organizations: Organization[] =
      await this.organizationRepository.find({ where: { id:In(organizationIds),isDeleted: false } });
    return organizations;
  }

  async findOne(id: number) {
    const organization: Organization =
      await this.organizationRepository.findOne({
        where: { id: id, isDeleted: false },
      });
    return organization;
  }

  async update(
    id: number,
    updateOrganizationDto: UpdateOrganizationDto,
    user: PayloadDto,
  ) {
    const updatedOrganization: UpdateResult =
      await this.organizationRepository.update(id, {
        ...updateOrganizationDto,
        updatedBy: user.id,
      });
    this.organizationRepository.save(updateOrganizationDto);
    return updatedOrganization;
  }

  async remove(id: number) {
    const organization: Organization =
      await this.organizationRepository.findOne({
        where: { id: id, isDeleted: false },
      });
    await this.organizationRepository.update(id, { isDeleted: true });
    return { message: 'Organization deleted successfully' };
  }
}
