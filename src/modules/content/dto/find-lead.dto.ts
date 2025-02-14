import { IsNumber, IsObject, ValidateNested } from "class-validator";
import { PeopleFiltersDto, CompaniesFiltersDto } from "../../lead-management/lead-providers/dto/ocean-search-params.dto";
import { Type } from "class-transformer";

export class FindLeadsRequestDto {
    @IsObject()
    @ValidateNested()
    @Type(() => PeopleFiltersDto)
    peopleFilters:PeopleFiltersDto

    @IsObject()
    @ValidateNested()
    @Type(() => CompaniesFiltersDto)
    companiesFilters:CompaniesFiltersDto
    
    @IsNumber()
    target:number
    
    @IsObject()
    context:object
}