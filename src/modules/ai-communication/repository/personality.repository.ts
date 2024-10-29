import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PersonalityEntity } from '../entities/personality.entity';


@Injectable()
export class PersonalityRepository {
  constructor(
    @InjectRepository(PersonalityEntity)
    private readonly personalityRepository: Repository<PersonalityEntity>,
  ) {}

  async findAll(): Promise<PersonalityEntity[]> {
    return this.personalityRepository.find();
  }

  async findById(id: number): Promise<PersonalityEntity> {
    return this.personalityRepository.findOne({ where: { id } })
  }
}
