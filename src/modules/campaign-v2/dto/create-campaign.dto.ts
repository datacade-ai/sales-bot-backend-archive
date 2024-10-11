import {IsString} from 'class-validator';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';

export class CreateCampaignDto {
    @IsString()
    name: string;

    userOrganization?: UserOrganizations;

    createdBy?: number
}
