import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ToneEntity } from '../entities/tone.entity';

@Injectable()
export class ToneRepository {
  constructor(
    @InjectRepository(ToneEntity)
    private readonly toneRepository: Repository<ToneEntity>,
  ) {}

  async findAll(): Promise<ToneEntity[]> {
    return this.toneRepository.find();
  }

  async findById(id: number): Promise<ToneEntity> {
    return this.toneRepository.findOne({ where: { id } })
  }
}
