import { InjectRepository } from '@nestjs/typeorm';
import {Role} from '../roles/entities/roles.entity'
import { Inject, Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';

@Injectable()
export class RoleService {
    constructor(
        @InjectRepository(Role) private roles: Repository<Role> 
    ) {}

    async getRoleByName(name: string): Promise<Role> {
        return await this.roles.findOne({where: {name}});
    }
}

export default RoleService;