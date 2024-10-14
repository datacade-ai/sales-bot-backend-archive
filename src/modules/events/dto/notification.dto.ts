/* eslint-disable @typescript-eslint/no-explicit-any */
import { Type } from 'class-transformer';
import { IsNumber, IsObject, IsString, ValidateNested } from 'class-validator';

export class DataDto {
    @IsString()
    type: string;

    @IsString()
    message: string;

    @IsObject()
    data: Record<string, any>;
}

export class NotificationDto {

    @IsNumber()
    userId: number;

    @IsObject()
    @ValidateNested()
    @Type(() => DataDto)
    data: DataDto;
}