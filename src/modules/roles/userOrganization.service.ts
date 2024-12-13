import { BadRequestException, Inject, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CreateRoleDto } from './dto/create-role.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { UserOrganizations } from './entities/userOrganization.entity';
import { In, Repository } from 'typeorm';
import { OrganizationService } from 'src/modules/organization/organization.service';
import { UsersService } from 'src/modules/home/redacted';
import { NotFoundError } from 'rxjs';
import { forwardRef } from '@nestjs/common';
import { Role } from './entities/roles.entity';
import { CustomQueryRunner } from 'src/db-transaction-manager/queryRunner.service';
import { CreateOrganizationDto } from '../organization/dto/create-organization.dto';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { RoleHierarchyService } from './service/role-hierarchy.service';
import { RoleService } from './role.service';
import { UserContext } from 'src/common/interfaces/context.interface';

@Injectable()
export class UserOrganizationService {
  constructor(
    @InjectRepository(UserOrganizations)
    private userOrganizationRepository: Repository<UserOrganizations>,
    @Inject(forwardRef(() => OrganizationService))
    private organizationService: OrganizationService,
    @Inject(forwardRef(() => UsersService))
    private userService: UsersService,
    private readonly roleHierarchyService: RoleHierarchyService,
    private readonly roleService: RoleService
  ) {}

  async create(
    createRoleDto: CreateRoleDto,
    userId: number,
  ): Promise<UserOrganizations> {
    
    const organization = await this.organizationService.findOne(
      createRoleDto.organizationId,
    );
    const user = await this.userService.findOne(createRoleDto.userId);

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

    const role = this.userOrganizationRepository.create({
      organization: organization,
      user: user,
      role: {id:createRoleDto.roleId},
    });
    role.createdBy = userId;
    const createdRole: UserOrganizations = await this.userOrganizationRepository.save(role);

    return createdRole;
  }

  findAll(organizationId: number): Promise<UserOrganizations[]> {
    const roles = this.userOrganizationRepository.find({
      where: {
        organization: {id:organizationId},
      },
    });
    return roles;
  }

  findOne(organizationId: number, userId: number): Promise<UserOrganizations> {
    const role = this.userOrganizationRepository.findOne({
      where: {
        organization: {id:organizationId},
        user: {id:userId},
      },
      relations: ['role', 'organization'],
    });
    return role;
  }

  findOneById(userOrganizationId:number): Promise<UserOrganizations> {
    return this.userOrganizationRepository.findOne({
      where: {id:userOrganizationId},
    });
  }

  findOneByIdWithRoleAndOrganization(userOrganizationId:number): Promise<UserOrganizations> {
    return this.userOrganizationRepository.findOne({
      where: {id:userOrganizationId},
      relations:{
        role:true,
        organization:true
      }
    });
  }

  private async validateUserOrganization(userOrganizationId:number): Promise<UserOrganizations> {
    const userOrganization = await this.findOneByIdWithRoleAndOrganization(userOrganizationId);

    if(!userOrganization){
      throw new NotFoundException('User organization not found');
    }

    return userOrganization;
  }

  async updateById(userOrganizationId:number, data:Partial<UserOrganizations>): Promise<void> {
    await this.userOrganizationRepository.update(userOrganizationId, data);
  }

  private async findByOrganizationIdAndRolesForWhatsapp(userOrganizationId:number,organizationId:number, roles:Roles[]): Promise<UserOrganizations[]> {
    return this.userOrganizationRepository.find({
      where: [
        {
          organization: { id:organizationId },
          role: { name: In(roles) },
          isWhatsappEnabled: true
        },
        {
          id: userOrganizationId,
          isWhatsappEnabled: true,
          organization: { id:organizationId }
        }
      ]
    })
  }

  async update(context:UserContext, roleToUpdate:Roles, userOrganizationId:number) {
    const { contextRole,contextOrganizationId } = context;

    this.roleHierarchyService.canManageRole(contextRole,roleToUpdate);

    const userOrganization = await this.findOneByIdWithRoleAndOrganization(userOrganizationId);

    if(!userOrganization){
      throw new NotFoundException('User organization not found');
    }

    if( userOrganization.organization.id !== contextOrganizationId ){
      throw new UnauthorizedException('You are not authorized to update this user organization');
    }

    const role = await this.roleService.getRoleByName(roleToUpdate);

    if(!role){
      throw new NotFoundException('Role not found');
    }

    await this.userOrganizationRepository.update(userOrganizationId,{role:role});
  }

  async toggleStatus(userContext:UserContext, userOrganizationId:number) {
    const { contextRole:contextRole, contextOrganizationId:contextOrganizationId } = userContext;
    const userOrganization = await this.findOneByIdWithRoleAndOrganization(userOrganizationId);

    if(!userOrganization){
      throw new NotFoundException('User organization not found');
    }

    if( userOrganization.organization.id !== contextOrganizationId ){
      throw new UnauthorizedException('You are not authorized to update this user organization');
    }

    const { role } = userOrganization
    
    this.roleHierarchyService.canManageRole(contextRole,role.name);

    await this.userOrganizationRepository.update(
      userOrganizationId,
      {
        isDeleted: !userOrganization.isDeleted
      });
    return { message: 'Role status updated successfully' };
  }

  async getUserOrganizationRole(userId: number, organizationId: number) {
    const roles = await this.userOrganizationRepository.findOne({
      where: {
        user: {id:userId},
        organization: {id:organizationId},
      },
      relations: ['role', 'organization'],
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
        user: {id:userId},
      },
      relations: ['organization', 'role'],
    });

    if (!roles) {
      throw new NotFoundError('Role not found');
    } else {
      return roles;
    }
  }

  async getAllOrganizationUsers(organizationId: number, isDeleted?:boolean): Promise<UserOrganizations[]>{
    return this.userOrganizationRepository.find({
      where: {
        organization: { id: organizationId },
        ...(isDeleted !== undefined && { isDeleted })
      },
      relations:{
        user:true,
        role:true
      }
    });
  }

  async getAllOrganizationUsersids(organizationId: number): Promise<number[]>{
    const roles = await this.getAllOrganizationUsers( organizationId, false )

    if (!roles) {
      throw new NotFoundError('No Users in the current organization');
    } else {
      const users = []
      roles.map((role) => {
        users.push(role.user)
      })
      return users;
    }
  }

  async createUserOrganization(queryRunner:CustomQueryRunner, userId:number, role:Role, organizationDto:CreateOrganizationDto){
    const organization = await this.organizationService.createOrganization(queryRunner,organizationDto, userId);
    const userOrganizationDto = {
      organization:organization,
      userId:userId,
      role:role
    }
    await queryRunner.create<UserOrganizations>(UserOrganizations,userOrganizationDto);
  }

  async findUserPhoneNumbersByOrganizationAndRoles(userOrganizationId:number,organizationId:number, roles:Roles[]): Promise<string[]>{
    const userOrganizations = await this.findByOrganizationIdAndRolesForWhatsapp(userOrganizationId,organizationId, roles);
    return userOrganizations.map(userOrganization => userOrganization.whatsappPhoneNumber);
  }

  async toggleWhatsappNotification(userOrganizationId:number): Promise<void> {
    const userOrganization = await this.findOneById(userOrganizationId);

    if( ! userOrganization ){
      throw new NotFoundException('User organization not found');
    }

    if ( !userOrganization.whatsappPhoneNumber) {
      throw new BadRequestException('Whatsapp phone number is not set');
    }

    await this.updateById(userOrganizationId, { isWhatsappEnabled: !userOrganization.isWhatsappEnabled });
  }

  async getUserOrganizationDetails(userOrganizationId:number){
    const userOrganization = await this.validateUserOrganization(userOrganizationId);

    return {
      isWhatsappEnabled: userOrganization.isWhatsappEnabled,
      whatsappPhoneNumber: userOrganization.whatsappPhoneNumber
    };
  }

  async addWhatsappPhoneNumber(userOrganizationId:number, whatsappPhoneNumber:string): Promise<void> {
    const userOrganization = await this.validateUserOrganization(userOrganizationId);
    await this.updateById( userOrganization.id, { whatsappPhoneNumber , isWhatsappEnabled:true });
  }
}

