import { IsString, IsInt } from 'class-validator';

export class CreateCampaignEmailDto {
  @IsString()
  campaign_id: string;

  @IsInt()
  num_emails: number;
}
