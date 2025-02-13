/* eslint-disable @typescript-eslint/no-explicit-any */
import { EmploymentHistoryDto } from './employmentHistory.dto';
import { OrganizationDto } from './company.dto';
import { PhoneNumberDto } from './phoneNumbers.dto';

export class RecipientEmployeeDto {
    id: string;
    first_name: string;
    last_name: string;
    name: string;
    linkedin_url: string;
    title: string;
    email_status: string;
    photo_url: string;
    twitter_url?: string;
    github_url?: string;
    facebook_url?: string;
    extrapolated_email_confidence?: any;
    headline: string;
    email: string;
    organization_id: string;
    employment_history: EmploymentHistoryDto[];
    state: string;
    city: string;
    country: string;
    organization: OrganizationDto;
    is_likely_to_engage: boolean;
    departments: string[];
    subdepartments: string[];
    seniority: string;
    functions: any[];
    phone_numbers: PhoneNumberDto[];
    intent_strength?: any;
    show_intent: boolean;
    revealed_for_current_team: boolean;
    persona_id:number;
  }
  