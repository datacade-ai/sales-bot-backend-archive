import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import axios, { AxiosResponse } from 'axios';
import { firstValueFrom } from 'rxjs';
import FormData from 'form-data';

@Injectable()
export class ApolloService {
  constructor(private readonly httpService: HttpService) {}

  async getNumberOfCompanies(): Promise<any> {
    const url = process.env.APOLO_SEARCH_COMPANIES; //'https://example.invalid';

    // Create form data
    const form = new FormData();
    form.append('organization_locations[]', 'San Francisco'); // this should come from params
    form.append('q_organization_keyword_tags[]', 'San Francisco'); // this should come from params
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

        return {totalData: response.data.pagination.total_entries};
    } catch (error) {
        console.error('Error sending email:', error.response ? error.response.data : error.message);
        throw error;
    }
  }
}