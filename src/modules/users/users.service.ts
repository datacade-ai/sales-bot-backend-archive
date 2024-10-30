import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { UserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { Users } from './entities/user.entity';
import { PasswordHashingService } from './password-hashing.service';
import { In, Repository, UpdateResult } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { CreateRoleDto } from 'src/modules/roles/dto/create-role.dto';
import {RoleService} from 'src/modules/roles/role.service'
import { UserInviteService } from './service/user-invite.service';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { CreateOwnerDto } from './dto/create-owner.dto';
import { CreateOrganizationDto } from '../organization/dto/create-organization.dto';
import { CustomQueryRunner } from 'src/db-transaction-manager/queryRunner.service';
import { Role } from '../roles/entities/roles.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(Users)
    private readonly userRepository: Repository<Users>,
    private readonly userOrganizationService: UserOrganizationService,
    private readonly roleService: RoleService,
    private readonly userInviteService: UserInviteService
  ) {}

  private async associateUserWithOrganization( userId: number, organizationId: number, roleName: Roles , inviteToken: string): Promise<void> {

    if ( ! organizationId || ! roleName ) {
      return;
    }

    const role = await this.roleService.getRoleByName( roleName );
    const roleDto: CreateRoleDto = {
      userId: userId,
      organizationId: organizationId,
      roleId: role.id
    };

    await this.userOrganizationService.create(roleDto, userId);
    await this.userInviteService.removeUserInviteByInviteToken(inviteToken);
  }

  async findUserByEmail(email:string):Promise<Users>{
    return this.userRepository.findOne({
      where:{ email }
    }).catch((error)=>{
      throw new BadRequestException(error);
    })
  }

  private async checkUserEmail(email:string){
    const userEmail = await this.findUserByEmail(email);

    if (userEmail) {
      throw new BadRequestException(`User with email ${userEmail.email} already exist`);
    }
  }

  private async checkInviteToken(inviteToken:string,email:string){
    const payload = await this.userInviteService.validateInviteToken(inviteToken);

    if (payload.email !== email) {
      throw new BadRequestException('Invalid invite token');
    }
    return payload;
  }

  async createUser(userDto: UserDto): Promise<Users | BadRequestException> {
    const { inviteToken , email } = userDto;

    await this.checkUserEmail(email);
    const payload = await this.checkInviteToken(inviteToken,email);

    const password: string = await PasswordHashingService.hashPassword(userDto.password);

    const createUserDto: Partial<Users> = {
      name: userDto.name,
      email: userDto.email,
      password: password,
      designation: userDto.designation,
      department: userDto.department,
      linkedin: userDto.linkedIn,
      phone: userDto.phone,
    };

    const user = this.userRepository.create(createUserDto);
    const savedUser: Users = await this.userRepository.save(user);

    const { organizationId , role } = await this.userInviteService.findUserInviteByWhereClause({ email: payload.email, inviteToken });
    
    await this.associateUserWithOrganization(savedUser.id, organizationId, role.name, inviteToken);

    return savedUser;
  }

  private async userOrganizationTransaction(userDto:UserDto, organizationDto:CreateOrganizationDto, role:Role){
    const password: string = await PasswordHashingService.hashPassword(userDto.password);
    const createUserDto: Partial<Users> = {
      name: userDto.name,
      email: userDto.email,
      password: password,
      designation: userDto.designation,
      department: userDto.department,
      linkedin: userDto.linkedIn,
      phone: userDto.phone,
    };

    const queryRunner = new CustomQueryRunner();
    await queryRunner.startTransaction("READ COMMITTED");
    try {
      
      const user = await queryRunner.create<Users>(Users,createUserDto);
      await this.userOrganizationService.createUserOrganization(queryRunner,user.id,role,organizationDto);
      await queryRunner.commitTransaction();

    } catch (error) {
      
      await queryRunner.rollbackTransaction();
      throw new BadRequestException(error);

    } finally {
      await queryRunner.release();
    }
  }

  async createOwner(createOwnerDto: CreateOwnerDto){
    const { user , organization  } = createOwnerDto;
    
    const { email , inviteToken } = user;
    const userInvite = await this.userInviteService.findUserInviteByWhereClause({ email , inviteToken });

    if (! userInvite ) {
      throw new BadRequestException('Invalid invite token');
    }

    const { role } = userInvite;

    if ( role.name != Roles.ORGANIZATION_OWNER) {
      throw new BadRequestException('invalid role');
    }

    await this.checkUserEmail(email);
    await this.checkInviteToken(inviteToken,email);
    await this.userOrganizationTransaction(user,organization, role);
    await this.userInviteService.removeUserInviteByInviteToken(inviteToken);
  }

  async adminCreateUser(userDto: UserDto,userId: number,organizationId:number): Promise<Users | BadRequestException> {
    const password: string = await PasswordHashingService.hashPassword(userDto.password);

    const userEmail = await this.userRepository.findOne({
      where: { email: userDto.email, isDeleted: false},
    });
    
    if (userEmail) {
      throw new BadRequestException(`User with email ${userEmail.email} already exist`);
    }

    const createUserDto: Partial<Users> = {
      name: userDto.name,
      email: userDto.email,
      password: password,
      designation: userDto.designation,
      department: userDto.department,
      linkedin: userDto.linkedIn,
      phone: userDto.phone,
      createdBy: userId,           
    };
    
    const user = this.userRepository.create(createUserDto);
    const savedUser = await this.userRepository.save(user);
    const role = await this.roleService.getRoleByName(Roles.ORGANIZATION_ADMIN);
    const roleDto:CreateRoleDto = {
      userId: savedUser.id,
      organizationId: organizationId,
      roleId: role.id
    }

    await this.userOrganizationService.create(roleDto,userId)

    return savedUser
  }

  async findAll(organizationId:number): Promise<Users[] | NotFoundException> {
    const usersIdList:number[] = await this.userOrganizationService.getAllOrganizationUsersids(organizationId) 
    
    const users: Users[] = await this.userRepository.find({
      where: { 
        isDeleted: false,
        id: In(usersIdList)
      },
    });

    if (users.length != 0) {
      return users;
    } else {
      return new NotFoundException('No Users found');
    }
  }

  async findOne(
    id: number
  ): Promise<Users> {
    
    const user: Users = await this.userRepository.findOne({
      where: { 
        id: id, 
        isDeleted: false 
      },
    });
    if (user) {
      return user;
    } else {
      throw new NotFoundException(`User with id ${id} does not exist...`);
    }
  }

  async update(
    id: number,
    updateUserDto: UpdateUserDto
  ): Promise<Users | NotFoundException> {

    if (updateUserDto.password) {
      updateUserDto.password = await PasswordHashingService.hashPassword(
        updateUserDto.password,
      );
    }

    const newUser: UpdateResult = await this.userRepository.update(
      id,
      updateUserDto,
    );

    if (newUser.affected === 0) {
      throw new BadRequestException('Bad Request no data updated');
    } else {
      const returnUser: Users | NotFoundException = await this.findOne(
        id
      );
      return returnUser;
    }
  }

  async remove(id: number, _organizationId:number) {
        
    const newUser: UpdateResult = await this.userRepository.update(id, {
      isDeleted: true,
    });

    return newUser;
  }

  async isInOrganization(userId:number,organizationId:number):Promise<boolean> {
    const usersIdList:number[] = await this.userOrganizationService.getAllOrganizationUsersids(organizationId)
    
    if (!usersIdList.includes(userId)) {
      return false;
    } else {
      return true;
    }
  }
}
