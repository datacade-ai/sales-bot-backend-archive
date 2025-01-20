import { InjectRepository } from '@nestjs/typeorm';
import {Role} from '../roles/entities/roles.entity'
import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Roles } from 'src/common/db/seeds/utils/enums';
import { Logger } from '@nestjs/common';

@Injectable()
export class RoleService {
    private readonly logger = new Logger(RoleService.name);
    constructor(
        @InjectRepository(Role) private roles: Repository<Role> 
    ) {}

    async getRoleByName(name: Roles ): Promise<Role> {
        this.logger.debug("Getting role by name", { name });
        return this.roles.findOne({where: { name }});
    }
}

export default RoleService;