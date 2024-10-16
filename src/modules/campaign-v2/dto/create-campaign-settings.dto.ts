import { IsArray, IsNotEmpty, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { Campaign } from '../entities/campaigns.entity';
import { ApiProperty } from '@nestjs/swagger';
import { ValidateNested } from 'class-validator';

type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export class FollowupObjectDto {

    @ApiProperty({type: Number})
    order: number;

    @ApiProperty({type: Number})
    daysAfter: number;
}


export class CampaignSettingsDto {
    
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    allowSendingFrom: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    allowSendingTo: string;

    @ApiProperty({type: FollowupObjectDto, isArray: true})
    @IsArray()
    @ValidateNested({each: true})
    @Type(() => FollowupObjectDto)
    followups: FollowupObjectDto[];

    @ApiProperty({type: Number, isArray: true, enum: [0,1,2,3,4,5,6]})
    @IsArray()
    dayOfWeek: DayOfWeek[];

    campaign?: Campaign;

    createdBy:number;
}