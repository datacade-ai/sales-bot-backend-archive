import { IsString, IsNotEmpty, IsOptional, IsNumber, IsArray, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';
import { NumEmployeesRangeDto } from './employee-number.dto';  // Assuming EmployeeRange is a separate DTO
import { Campaign } from '../entities/campaigns.entity';

export class SearchParamsDto {

    @Type(()=>Campaign)
    campaign?: Campaign;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    keyword?: string[];

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    locations?: string[];

    @IsNumber()
    @IsOptional()
    leadPerCompany?: number;

    @IsNotEmpty()
    @IsObject()
    @ValidateNested()
    @Type(() => NumEmployeesRangeDto)  // Assuming EmployeeRange is properly defined
    employeeNumberRange: NumEmployeesRangeDto;
}
