import { Inject, Injectable } from '@nestjs/common';
import { CreateAttributeDto } from './dto/create-attribute.dto';
import { UpdateAttributeDto } from './dto/update-attribute.dto';
import { PayloadDto } from '../../guards/dto/payload.dto';
import { Role } from '../roles/entities/roles.entity';
import { Attribute } from './entities/attribute.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';
import { UserOrganizationService } from 'src/modules/roles/userOrganization.service';

@Injectable()
export class AttributesService {
  constructor(
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,

    @InjectRepository(Attribute)
    private attributeRepository: Repository<Attribute>,

    @Inject(UserOrganizationService)
    private userOrganisationService: UserOrganizationService,
  ) {}

  create(createAttributeDto: CreateAttributeDto, user: PayloadDto) {
    const { roleId, ...rest } = createAttributeDto;

    const role = this.roleRepository.findOne({ where: { id: roleId } });

    // Check if the role id is valid
    if (!role) {
      throw new Error('Role not found');
    }

    // Set the createdBy value to 1
    const attribute = {
      createdBy: user.id,
      roleId,
      ...rest,
    };

    const attributeEntity = this.attributeRepository.create(attribute as any);
    this.attributeRepository.save(attributeEntity);

    return attribute;
  }

  findAll() {
    return `This action returns all attributes`;
  }

  async findOne(userId: number, organizationId: number) {
    const role = await this.userOrganisationService.findOne(organizationId,userId);

    if (!role) {
      throw new Error('Role not found');
    }
    const attributes = await this.attributeRepository.find(
      { where: { role:{id:role.role.id},isDeleted:false,isFrontend:true }},
    )

    return attributes;
  }

  update(id: number, updateAttributeDto: UpdateAttributeDto) {
    return `This action updates a #${id} attribute`;
  }

  remove(id: number) {
    return `This action removes a #${id} attribute`;
  }
}
