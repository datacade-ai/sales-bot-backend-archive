import {IsNumber, IsString,IsObject,ValidateNested} from 'class-validator';
import { UserOrganizations } from 'src/modules/roles/entities/userOrganization.entity';
import { Approch } from './approch.enum';

export class CreateCampaignDto {
    @IsString()
    name: string;

    @IsNumber()
    userOrganization?: UserOrganizations;

    @IsNumber()
    createdBy?: number
}
