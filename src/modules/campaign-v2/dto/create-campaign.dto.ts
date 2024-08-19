import {IsNumber, IsString,IsObject,ValidateNested} from 'class-validator';
import { UserOrganization } from 'src/modules/roles/entities/userOrganization.entity';
import { Approch } from './approch.enum';

export class CreateCampaignDto {
    @IsString()
    name: string;

    @IsString()
    approach: Approch;

    @IsNumber()
    userOrganization?: UserOrganization;

    @IsNumber()
    createdBy?: number
}
