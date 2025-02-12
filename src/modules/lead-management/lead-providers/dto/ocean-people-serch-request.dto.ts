import { PeopleFiltersDto } from "./ocean-search-params.dto";
import { CompaniesFiltersDto } from "./ocean-search-params.dto";
import { RevealEmailsDto } from "./ocean-search-params.dto";
import { RevealPhonesDto } from "./ocean-search-params.dto";

export class OceanPeopleSearchRequestDto{
    size:number
    from?:number
    searchAfter?:string
    peopleFilters:PeopleFiltersDto
    companiesFilters:CompaniesFiltersDto
    revealEmails?:RevealEmailsDto
    revealPhones?:RevealPhonesDto
    onePersonPerDomain:boolean
}
