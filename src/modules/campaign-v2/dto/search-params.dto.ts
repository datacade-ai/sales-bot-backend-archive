import { IsNumber, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { NumEmployeesRangeDto } from './employee-number.dto';  // Assuming EmployeeRange is a separate DTO
import { Campaign } from '../entities/campaigns.entity';

export class SearchParamsDto {

    campaign?: Campaign;

    @IsArray()
    @IsOptional()
    keywords: string[];

    @IsArray()
    @IsOptional()
    locations: string[];
    
    @IsNumber()
    @IsOptional()
    leadPerCompany: number;

    @ValidateNested()
    @Type(() => NumEmployeesRangeDto)
    @IsOptional()
    numEmployeesRange: NumEmployeesRangeDto;
}
