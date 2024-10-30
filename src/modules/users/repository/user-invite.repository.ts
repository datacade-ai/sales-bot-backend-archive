import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserInvite } from '../entities/user-invite.entity';

@Injectable()
export class UserInviteRepository {
  constructor(
    @InjectRepository(UserInvite)
    private userInviteRepository: Repository<UserInvite>,
  ) {}

  async createAndInsertUserInvite(userInviteData: Partial<UserInvite>) {
    const newUserInvite = this.userInviteRepository.create(userInviteData);
    await this.userInviteRepository.insert(newUserInvite).catch((error) => {
      throw new BadRequestException(error);
    });
  }

  async findUserInviteByWhereClause(whereClause: Partial<UserInvite>): Promise<UserInvite | undefined> {
    return this.userInviteRepository.findOne({ where:whereClause , relations:{ role: true } }).catch((error) => {
      throw new BadRequestException(error);
    });
  }


  async findUserInvitesByWhereClause(whereClause: Partial<UserInvite>): Promise<UserInvite[] | undefined> {
    return this.userInviteRepository.find({ where:whereClause , relations:{ role: true } }).catch((error) => {
      throw new BadRequestException(error);
    });
  }

  async removeUserInviteByInviteToken(inviteToken: string) {
    return this.userInviteRepository.delete({ inviteToken }).catch((error) => {
      throw new BadRequestException(error);
    });
  }

  async deleteUserInviteById(id: number) {
    return this.userInviteRepository.delete({ id }).catch((error) => {
      throw new BadRequestException(error);
    });
  }

  async findUserInviteById(id: number): Promise<UserInvite | undefined> {
    return this.userInviteRepository.findOne({
       where: { id },
       relations:{ role: true }
       }).catch((error) => {
      throw new BadRequestException(error);
    });
  }
}

