import { IsString, IsNotEmpty, IsOptional, IsNumber, IsArray, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';
import { NumEmployeesRangeDto } from './employee-number.dto';  // Assuming EmployeeRange is a separate DTO
import { Campaign } from '../entities/campaigns.entity';

export class SearchParamsDto {

    campaign?: Campaign;

    @IsArray()
    @IsString({ each: true })
    @IsNotEmpty()
    keywords: string[];

    @IsArray()
    @IsString({ each: true })
    locations: string[];
    
    @IsNumber()
    leadPerCompany: number;

    @IsNotEmpty()
    @IsObject()
    @ValidateNested()
    @Type(() => NumEmployeesRangeDto)
    numEmployeesRange: NumEmployeesRangeDto;
}
