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

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(Users)
    private readonly userRepository: Repository<Users>,
    private readonly userOrganizationService: UserOrganizationService,
    private readonly roleService: RoleService
  ) {}

  async createUser(userDto: UserDto): Promise<Users | BadRequestException> {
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
    };

    const user = this.userRepository.create(createUserDto);
    const savedUser: Users = await this.userRepository.save(user);
    savedUser.createdBy = savedUser.id;
    await this.userRepository.save(savedUser);
    return savedUser;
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
    const role = await this.roleService.getRoleByName('OrganizationUser');
    const roleDto:CreateRoleDto = {
      userId: savedUser.id,
      organizationId: organizationId,
      roleId: role.id
    }

    console.log(roleDto)

    await this.userOrganizationService.create(roleDto,userId)

    return savedUser
  }

  async findAll(organizationId:number): Promise<Users[] | NotFoundException> {
    const usersIdList:number[] = await this.userOrganizationService.getAllOrganizationUsers(organizationId) 
    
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
    const usersIdList:number[] = await this.userOrganizationService.getAllOrganizationUsers(organizationId)
    
    if (!usersIdList.includes(userId)) {
      return false;
    } else {
      return true;
    }
  }
}
