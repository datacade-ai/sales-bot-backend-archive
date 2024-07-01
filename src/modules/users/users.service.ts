import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { UserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { PasswordHashingService } from './password-hashing.service';
import { In, Repository, UpdateResult } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { PayloadDto } from '../../guards/dto/payload.dto';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';
import { CreateRoleDto } from 'src/modules/roles/dto/create-role.dto';
import {RoleService} from 'src/modules/roles/role.service'

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly Hash: PasswordHashingService,
    private readonly userOrganizationService: UserOrganizationService,
    private readonly roleService: RoleService
  ) {}

  async createUser(userDto: UserDto): Promise<User | BadRequestException> {
    const password: string = await this.Hash.hashPassword(userDto.password);

    const userEmail = await this.userRepository.findOne({
      where: { email: userDto.email, isDeleted: false},
    });

    if (userEmail) {
      throw new BadRequestException(`User with email ${userEmail.email} already exist`);
    }

    const createUserDto: Partial<User> = {
      name: userDto.name,
      email: userDto.email,
      password: password,
      designation: userDto.designation,
      department: userDto.department,
      linkedin: userDto.linkedIn,
      phone: userDto.phone,
    };

    const user = this.userRepository.create(createUserDto);
    const savedUser: User = await this.userRepository.save(user);
    savedUser.createdBy = savedUser.id;
    await this.userRepository.save(savedUser);
    return savedUser;
  }

  async adminCreateUser(userDto: UserDto,reqUser:PayloadDto,organizationId:number): Promise<User | BadRequestException> {
    const password: string = await this.Hash.hashPassword(userDto.password);

    const userEmail = await this.userRepository.findOne({
      where: { email: userDto.email, isDeleted: false},
    });
    
    if (userEmail) {
      throw new BadRequestException(`User with email ${userEmail.email} already exist`);
    }

    const createUserDto: Partial<User> = {
      name: userDto.name,
      email: userDto.email,
      password: password,
      designation: userDto.designation,
      department: userDto.department,
      linkedin: userDto.linkedIn,
      phone: userDto.phone,
      createdBy: reqUser.id,           
    };
    
    const user = this.userRepository.create(createUserDto);
    const savedUser = await this.userRepository.save(user);
    const role = await this.roleService.getRoleByName('OrganizationUser');
    const roleDto:CreateRoleDto = {
      userId: savedUser.id,
      organizationId: organizationId,
      roleId: role.id
    }

    console.log(roleDto)

    await this.userOrganizationService.create(roleDto,reqUser)

    return savedUser
  }

  async findAll(organizationId:number): Promise<User[] | NotFoundException> {
    const usersIdList:number[] = await this.userOrganizationService.getAllOrganizationUsers(organizationId) 
    
    const users: User[] = await this.userRepository.find({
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
    id: number,
    organizationId: number,
  ): Promise<User | NotFoundException> {
    
    // const isInOrg = await this.isInOrganization(id,organizationId)

    // if (!isInOrg) {
    //   throw new NotFoundException(`User with id ${id} does not exist in the organization`);
    // }
    
    const user: User = await this.userRepository.findOne({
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
    updateUserDto: UpdateUserDto,
    organizationId: number,
  ): Promise<User | NotFoundException> {

    // const isInOrg = await this.isInOrganization(id,organizationId)
    // if (!isInOrg) {
    //   throw new NotFoundException(`User with id ${id} does not exist in the organization`);
    // }

    const user: User = await this.userRepository.findOne({
      where: { id: id, isDeleted: false },
    });
    if (updateUserDto.password) {
      updateUserDto.password = await this.Hash.hashPassword(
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
      const returnUser: User | NotFoundException = await this.findOne(
        id,
        organizationId,
      );
      return returnUser;
    }
  }

  async remove(id: number, organizationId:number) {
    
    // const isInOrg = await this.isInOrganization(id,organizationId)
    // if (!isInOrg) {
    //   throw new NotFoundException(`User with id ${id} does not exist in the organization`);
    // }
    
    const user: User = await this.userRepository.findOne({
      where: { id: id, isDeleted: false },
    });
    
    const newUser: UpdateResult = await this.userRepository.update(id, {
      isDeleted: true,
    });
    return newUser;
  }

  async isInOrganization(userId:number,organizationId:number):Promise<boolean> {
    const usersIdList:number[] = await this.userOrganizationService.getAllOrganizationUsers(organizationId)
    
    if (!usersIdList.includes(userId)) {
      return false;
    } else {
      return true;
    }
  }
}
