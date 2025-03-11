import { Injectable } from '@nestjs/common';
import axios from 'axios';
import FormData from 'form-data';
import { GetCompaniesCountDto } from './dto/get_companies_count.dto';

@Injectable()
export class ApolloService {
  constructor() {}
    
  async getNumberOfCompanies(params: GetCompaniesCountDto): Promise<{total_companies: number}> {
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
      if (error instanceof Error) {
        console.error('Error fetching companies:', error.message);
      } else {
        console.error('Error fetching companies:', error);
      }
      throw error;
    }
  }
}