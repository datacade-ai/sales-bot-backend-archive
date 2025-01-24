/* eslint-disable @typescript-eslint/no-explicit-any */
import { PrimaryPhoneDto } from './primaryPhone.dto';

export class OrganizationDto {
    id: string;
    name: string;
    website_url: string;
    blog_url?: string | null;
    angellist_url?: string | null;
    linkedin_url: string;
    twitter_url?: string | null;
    facebook_url?: string | null;
    primary_phone: PrimaryPhoneDto;
    languages: any[];
    alexa_ranking: number;
    phone: string;
    linkedin_uid: string;
    founded_year: number;
    publicly_traded_symbol?: string | null;
    publicly_traded_exchange?: string | null;
    logo_url: string;
    crunchbase_url?: string | null;
    primary_domain: string;
    sanitized_phone: string;
    industry: string;
    keywords: string[];
    estimated_num_employees: number;
    industries: string[];
    secondary_industries: any[];
    snippets_loaded: boolean;
    industry_tag_id: string;
    industry_tag_hash: { [key: string]: string };
    retail_location_count: number;
    raw_address: string;
    street_address: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  }
  