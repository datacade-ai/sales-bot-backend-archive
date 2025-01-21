import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LanguageEntity } from '../entities/language.entity';

@Injectable()
export class LanguageRepository {
  constructor(
    @InjectRepository(LanguageEntity)
    private readonly languageRepository: Repository<LanguageEntity>,
  ) {}

  async findAll(): Promise<LanguageEntity[]> {
    return this.languageRepository.find();
  }

  async findById(id: number): Promise<LanguageEntity> {
    return this.languageRepository.findOne({ where: { id } });
  }
}
