/* eslint-disable @typescript-eslint/no-explicit-any */
import { OrganizationDto } from './company.dto';

export class RecipientOrganizationDto extends OrganizationDto {
    owned_by_organization_id?: string | null;
    departmental_head_count: { [key: string]: number };
    intent_strength?: any;
    show_intent: boolean;
    has_intent_signal_account: boolean;
    intent_signal_account?: any;
  }
  