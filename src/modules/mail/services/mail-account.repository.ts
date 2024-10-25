import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {  In, Repository } from 'typeorm';
import { MailboxAccount } from '../entities/mailboxAccount.entity';

@Injectable()
export class MailboxAccountRepository {
  constructor(
    @InjectRepository(MailboxAccount)
    private readonly mailAccountRepository: Repository<MailboxAccount>,
  ) {}

  async findByUserOrganizationIdsAndOrganization( userOrganizationIds:number[], organizationId:number ) {
    return this.mailAccountRepository.find({
        where: {
            baseColumn:{
                userOrganizationId: In(userOrganizationIds)
            },
            organizationId
        }
    }).catch((error)=>{
        throw new BadRequestException(error)
    })
  }

  async findByUserOrganizationId(userOrganizationId:number) {
    return this.mailAccountRepository.find({
        where: {
            baseColumn: {
                userOrganizationId
            }
        },
        relations:{
            organization: true
        }
    })
  }
}

