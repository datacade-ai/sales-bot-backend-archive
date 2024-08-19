import { EmailDto } from './genratedEmail.dto';
import { ResearchDto } from './research.dto';
import { RecipientEmployeeDto } from './recipientEmployee.dto';
import { RecipientOrganizationDto } from './recepientCompany.dto';

export class MainResponseDto {
    campaign_id: number;
    organization_id: number;
    emails: EmailDto[];
    research: ResearchDto[];
    recipient_employee_apollo: RecipientEmployeeDto;
    recipient_organization_apollo: RecipientOrganizationDto;
  }
  