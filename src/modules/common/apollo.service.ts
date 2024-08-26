import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import axios, { AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';
import FormData from 'form-data';
import { GetCompaniesCountDto } from './dto/get_companies_count.dto';

@Injectable()
export class ApolloService {
  constructor(private readonly httpService: HttpService) {}

  // async searchCompanies(apiKey: string, searchParams: any): Promise<AxiosResponse<any>> {
  //   const url = 'https://example.invalid';
  //   const headers = { 'Content-Type': 'application/json' };
  //   const body = {
  //     api_key: apiKey,
  //     ...searchParams,
  //   };
  //   console.log("here2");
  //   try {
  //     const response = await firstValueFrom(this.httpService.post(url, body, { headers }));
  //     return response.data;
  //   } catch (error) {
  //     throw new HttpException(
  //       error.response?.data || 'An error occurred while searching for companies',
  //       error.response?.statuss || HttpStatus.INTERNAL_SERVER_ERROR,
  //     );
  //   }
  // }
  
  
  async getNumberOfCompanies(params: GetCompaniesCountDto): Promise<any> {
    const url = 'https://example.invalid';

    // Create form data
    const form = new FormData();
    params.organization_locations.forEach(location => form.append('organization_locations[]', location));
    params.q_organization_keyword_tags.forEach(tag => form.append('q_organization_keyword_tags[]', tag));
    form.append('page', '1');
    form.append('per_page', '1');

    try {
        const response = await axios.post(url, form, {
            headers: {
                ...form.getHeaders(),
                'X-Api-Key': process.env.APOLO_API_KEY,
                'Cache-Control': 'no-cache',
            }
        });

      return {total_companies: response.data.pagination.total_entries};
      //return response.data
    } catch (error) {
      console.error('Error fetching companies:', error.response ? error.response.data : error.message);
      throw error;
    }
  }
}