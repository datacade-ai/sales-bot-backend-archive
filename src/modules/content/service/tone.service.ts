import { Injectable } from '@nestjs/common';
import { ToneRepository } from '../repository/tone.repository';

@Injectable()
export class ToneService {
  constructor(private readonly toneRepository: ToneRepository) {}

  async getAllTonesTypes() {
    const tones = await this.toneRepository.findAll();
    return tones.map(tone => ({
        id: tone.id,
        type: tone.type
    }));
  }

  async getToneById(id: number) {
    return this.toneRepository.findById(id);
  }

}

