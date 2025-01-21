import { Injectable } from '@nestjs/common';
import { LanguageRepository } from '../repository/language.repository';

@Injectable()
export class LanguageService {
  constructor(private readonly languageRepository: LanguageRepository) {}

  async getAllLanguages() {
    const languages = await this.languageRepository.findAll();
    return languages.map(language => ({
        id: language.id,
        language: language.language,
        flagCode: language.flagCode
    }));
  }

  async getLanguageById(id: number) {
    return this.languageRepository.findById(id);
  }
  
}

