import { Injectable } from '@nestjs/common';
import { PersonalityRepository } from '../repository/personality.repository';

@Injectable()
export class PersonalityService {
  constructor(private readonly personalityRepository: PersonalityRepository) {}

  async getAllPersonalities() {
    const personalities = await this.personalityRepository.findAll();
    return personalities.map(personality => ({
        id: personality.id,
        type: personality.type
    }));
  }

  async getPersonalityById(id: number) {
    return this.personalityRepository.findById(id);
  }
}

