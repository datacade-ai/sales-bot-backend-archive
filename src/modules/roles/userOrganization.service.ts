import { Inject, Injectable } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { UserOrganization } from './entities/userOrganization.entity';
import { Repository } from 'typeorm';
import { OrganizationService } from 'src/modules/organization/organization.service';
import { UsersService } from 'src/modules/home/redacted';
import { PayloadDto } from 'src/guards/dto/payload.dto';
import { NotFoundError } from 'rxjs';
import { forwardRef } from '@nestjs/common';

@Injectable()
export class UserOrganizationService {
  constructor(
    @InjectRepository(UserOrganization)
    private userOrganizationRepository: Repository<UserOrganization>,

    @Inject(forwardRef(() => OrganizationService))
    private organizationService: OrganizationService,

    @Inject(forwardRef(() => UsersService))
    private userService: UsersService,
  ) {}

  async create(
    createRoleDto: CreateRoleDto,
    reqUser: PayloadDto,
  ): Promise<UserOrganization> {
    
    const organization = await this.organizationService.findOne(
      createRoleDto.organizationId,
    );
    const user = await this.userService.findOne(createRoleDto.userId, organization.id);

    const exitsting = await this.findOne(
      createRoleDto.organizationId,
      createRoleDto.userId,
    );
    if (exitsting) {
      throw new Error(
        'Role already exists you can edit or delete the roles only',
      );
    }

    if (!organization || !user) {
      throw new Error('Organization or User not found');
    }

    const role = this.userOrganizationRepository.create(createRoleDto);
    role.createdBy = reqUser.id;
    const createdRole: UserOrganization = await this.userOrganizationRepository.save(role);

    return createdRole;
  }

  findAll(organizationId: number): Promise<UserOrganization[]> {
    const roles = this.userOrganizationRepository.find({
      where: {
        organizationId: organizationId,
      },
    });
    return roles;
  }

  findOne(organizationId: number, userId: number): Promise<UserOrganization> {
    const role = this.userOrganizationRepository.findOne({
      where: {
        organizationId: organizationId,
        userId: userId,
      },
    });
    return role;
  }

  update(updateRoleDto: UpdateRoleDto, organizationId: number) {
    const role = this.userOrganizationRepository.update(
      {
        organizationId: organizationId,
        userId: updateRoleDto.userId,
      },
      { roleId: updateRoleDto.roleId },
    );
    return { message: 'Role updated successfully' };
  }

  remove(organizationId: number, userId: number) {
    const role = this.userOrganizationRepository.update(
      {
        organizationId: organizationId,
        userId: userId,
      },
      { isDeleted: true },
    );
    return { message: 'Role deleted successfully' };
  }

  async getUserOrganizationRole(userId: number, organizationId: number) {
    const roles = await this.userOrganizationRepository.findOne({
      where: {
        userId: userId,
        organizationId: organizationId,
      },
    });

    if (!roles) {
      throw new NotFoundError('Role not found');
    } else {
      return roles;
    }
  }

  async getUserOrganizations(userId: number) {
    const roles = await this.userOrganizationRepository.find({
      where: {
        userId: userId,
      },
    });

    if (!roles) {
      throw new NotFoundError('Role not found');
    } else {
      return roles;
    }
  }

  async getAllOrganizationUsers(organizationId: number): Promise<number[]>{
    const roles = await this.userOrganizationRepository.find({
      where: {
        organizationId: organizationId,
        isDeleted: false,
      },
    });

    if (!roles) {
      throw new NotFoundError('No Users in the current organization');
    } else {
      const users = []
      roles.map((role) => {
        users.push(role.userId)
      })
      return users;
    }
  }
}