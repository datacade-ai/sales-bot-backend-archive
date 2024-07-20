import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class ApolloService {
  constructor(private readonly httpService: HttpService) {}

  async searchCompanies(apiKey: string, searchParams: any): Promise<AxiosResponse<any>> {
    const url = 'https://example.invalid';
    const headers = { 'Content-Type': 'application/json' };
    const body = {
      api_key: apiKey,
      ...searchParams,
    };
    console.log("here2");
    try {
      const response = await firstValueFrom(this.httpService.post(url, body, { headers }));
      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data || 'An error occurred while searching for companies',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}