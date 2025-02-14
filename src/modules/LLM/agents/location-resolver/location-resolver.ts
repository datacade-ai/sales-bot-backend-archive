/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PromptTemplate } from '@langchain/core/prompts';
import { StructuredOutputParser } from 'langchain/output_parsers';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';


export class CityAndCountryDto {
    city: string;
    country: string;
}

@Injectable()
export class LocationResolverLLMService {
  private model: GoogleGenerativeAI;
  private parser: StructuredOutputParser<any>;
  private CityAndCountrySchema: z.ZodObject<any>;

  constructor() {
    this.model = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

    this.CityAndCountrySchema = z.object({
      city: z.string().describe('The full name of the city'),
      country: z.string().describe('The full name of the country'),
    });

    this.parser = StructuredOutputParser.fromZodSchema(this.CityAndCountrySchema);
  }

  async getCityAndCountry(city: string, country: string): Promise<CityAndCountryDto> {
    const promptTemplate = await fs.promises.readFile(
      path.join(process.cwd(), 'src/modules/LLM/agents/location-resolver/prompt.txt'),
      'utf-8'
    );

    const prompt = new PromptTemplate({
      template: promptTemplate,
      inputVariables: ['city', 'country'],
    });

    try {
      const formattedPrompt = await prompt.format({ city, country });
      const geminiModel = this.model.getGenerativeModel({ model: 'gemini-pro' });
      const result = await geminiModel.generateContent(formattedPrompt);
      const response = result.response.text();
      const parsedOutput = await this.parser.parse(response);
      return parsedOutput;
    } catch (error) {
      throw new Error(`Failed to process city and country: ${error}`);
    }
  }
  
}