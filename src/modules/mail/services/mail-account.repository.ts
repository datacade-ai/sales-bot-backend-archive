import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { MailboxAccount } from '../entities/mailboxAccount.entity';
import { Hosts } from '../entities/mailHosts.enum';

@Injectable()
export class MailboxAccountRepository {
  constructor(
    @InjectRepository(MailboxAccount)
    private readonly mailAccountRepository: Repository<MailboxAccount>,
  ) {}

  async findByUserOrganizationIdsAndOrganization(userOrganizationIds: number[], organizationId: number) {
    const query = this.mailAccountRepository
    .createQueryBuilder('mailAccount')
    .select([
      'mailAccount.id AS "id"',
      'mailAccount.email AS "email"',
      'mailAccount.host AS "host"',
      'mailAccount.dailyCapacity AS "dailyCapacity"',
      'mailAccount.status AS "status"',
      'mailAccount.health AS "health"',
      'mailAccount.userOrganizationId AS "userOrganizationId"',
      'mailAccount.organizationId AS "organizationId"',
      'mailAccount.lastPlacementTestDate AS "lastPlacementTestDate"',
      'mailAccount.isDkimVerified AS "isDkimVerified"',
      'mailAccount.isSpfVerified AS "isSpfVerified"',
      'mailAccount.isDmarcVerified AS "isDmarcVerified"',
      'mailAccount.isActive AS "isActive"'
    ])
    // .leftJoinAndSelect(
    //   subQuery => {
    //     return subQuery.subQuery()
    //       .select([
    //         'pt.testEmails',
    //         'pt.createdAt AS "testCreatedAt"',
    //         'pt.status AS "testStatus"',
    //         'pt.mailboxAccountId AS "mailboxAccountId"'
    //       ])
    //       .from('placement_test', 'pt')
    //       .where('pt.id in (SELECT max(pt2.id) FROM placement_test pt2 group by pt2.mailbox_account_id)')
    //   },
    //   'placementTests',
    //   '"placementTests"."mailboxAccountId" = "REDACTED"."id"'
    // )
    .where('mailAccount.userOrganizationId IN (:...userOrganizationIds)', { userOrganizationIds })
    .andWhere('mailAccount.organizationId = :organizationId', { organizationId })

    return query.getRawMany()
      .catch((error) => {
        throw new BadRequestException(error);
      });
  }

  async findByUserOrganizationId(userOrganizationId:number, campaignId:number) {
    return this.mailAccountRepository.find({
        where: {
            baseColumn: {
                userOrganizationId
            },
            campaignMailboxes:{
              campaignId
            }
        },
        relations:{
            organization: true,
            campaignMailboxes:true
        }
    })
  }

  async findAllGmailAccounts() {
    return this.mailAccountRepository.find({
      where: { host: Hosts.GMAIL }
    })
  } 

  async findMailboxesByUserOrganizationIdAndIds(permittedUserOrganizationIds:number[],mailboxIds:number[]){
    return this.mailAccountRepository.find({
      where: { baseColumn: { userOrganizationId: In( permittedUserOrganizationIds) }, id: In( mailboxIds ) }
    })
  }
}

