import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsNumber, IsObject, IsOptional, IsString, ValidateNested } from 'class-validator';

export class RevealEmailsDto {
  @IsString()
  @IsOptional()
  @ApiPropertyOptional()
  webhookUrl?: string;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional()
  includeEmails?: boolean;
}

export class RevealPhonesDto {
  @ApiPropertyOptional()
  webhookUrl?: string;

  @ApiPropertyOptional()
  includePhones?: boolean;
}

export class SocialMediasDto {
  @IsString()
  @IsOptional()
  @ApiPropertyOptional({ enum: ['anyOf', 'allOf'] })
  mode?: 'anyOf' | 'allOf';

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['linkedin', 'x', 'facebook', 'instagram', 'youtube', 'xing', 'tiktok'] 
  })
  medias?: Array<'linkedin' | 'x' | 'facebook' | 'instagram' | 'youtube' | 'xing' | 'tiktok'>;
}

export class YearFoundedDto {
  @IsNumber()
  @IsOptional()
  @ApiPropertyOptional()
  to?: number;

  @IsNumber()
  @IsOptional()
  @ApiPropertyOptional()
  from?: number;
}

export class CountriesCountDto {
  @ApiPropertyOptional()
  to?: number;

  @ApiPropertyOptional()
  from?: number;
}

export class EmployeeCountDto {
  @ApiPropertyOptional()
  @IsNumber()
  to?: number;

  @ApiPropertyOptional()
  @IsNumber()
  from?: number;
}

export class WebTrafficVisitsDto {
  @ApiPropertyOptional()
  @IsNumber()
  to?: number;

  @ApiPropertyOptional()
  @IsNumber()
  from?: number;
}

export class MobileAppsDto {
  @ApiPropertyOptional()
  to?: number;

  @ApiPropertyOptional()
  from?: number;
}

export class GeolocationDto {
  @ApiPropertyOptional()
  @IsNumber()
  radius?: number;

  @ApiPropertyOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional()
  @IsNumber()
  longitude?: number;
}

export class LocationsCountDto {
  @ApiPropertyOptional()
  to?: number;

  @ApiPropertyOptional()
  from?: number;
}

export class DepartmentSizeDto {
  @ApiPropertyOptional()
  to?: number;

  @ApiPropertyOptional()
  from?: number;

  @ApiPropertyOptional()
  department?: string;
}

export class KeywordsDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  mode?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  keywords?: string[];
}

export class StateDto {
  @ApiPropertyOptional()
  country?: string;

  @ApiPropertyOptional()
  abbreviation?: string;
}

export class IndustriesDto {
  @ApiPropertyOptional()
  @IsString()
  mode?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({each:true})
  industries?: string[];
}

export class IndustryCategoriesDto {
  @ApiPropertyOptional()
  mode?: string;

  @ApiPropertyOptional({ type: [String] })
  industryCategories?: string[];
}

export class TechnologiesDto {
  @ApiPropertyOptional()
  @IsString()
  mode?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({each:true})
  technologies?: string[];
}

export class PeopleFiltersDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @ApiPropertyOptional({ type: [String] })
  includeIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  excludeIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  seniorities?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  jobTitles?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  excludeJobTitles?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  departments?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  countries?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  names?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['verified', 'guessed', 'catchAll', 'notAttempted'] 
  })
  emailStatuses?: Array<'verified' | 'guessed' | 'catchAll' | 'notAttempted'>;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  emails?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  keywords?: string[];

  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['country', 'departments', 'firstName', 'jobTitle', 'jobTitleEnglish', 'lastName', 'linkedinUrl', 'location', 'name', 'photo', 'seniorities', 'summary'] 
  })
  fieldsExist?: Array<'country' | 'departments' | 'firstName' | 'jobTitle' | 'jobTitleEnglish' | 'lastName' | 'linkedinUrl' | 'location' | 'name' | 'photo' | 'seniorities' | 'summary'>;

  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['country', 'departments', 'firstName', 'jobTitle', 'jobTitleEnglish', 'lastName', 'linkedinUrl', 'location', 'name', 'photo', 'seniorities', 'summary'] 
  })
  fieldsNotExist?: Array<'country' | 'departments' | 'firstName' | 'jobTitle' | 'jobTitleEnglish' | 'lastName' | 'linkedinUrl' | 'location' | 'name' | 'photo' | 'seniorities' | 'summary'>;

  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['verified', 'notFound', 'inProgress', 'notAttempted'] 
  })
  phoneStatuses?: Array<'verified' | 'notFound' | 'inProgress' | 'notAttempted'>;
}

export class CompaniesFiltersDto {
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  @ApiPropertyOptional({ type: [String], maxItems: 10 })
  lookalikeDomains?: string[];

  @IsNumber()
  @IsOptional()
  @ApiPropertyOptional()
  minScore?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  includeDomains?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  excludeDomains?: string[];

  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['0-1', '2-10', '11-50', '51-200', '201-500', '501-1000', '1001-5000', '5001-10000', '10001-50000', '50001-100000', '100001-500000', '500000+'] 
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  companySizes?: Array<'0-1' | '2-10' | '11-50' | '51-200' | '201-500' | '501-1000' | '1001-5000' | '5001-10000' | '10001-50000' | '50001-100000' | '100001-500000' | '500000+'>;

  @IsBoolean()
  @IsOptional()
  @ApiPropertyOptional({ default: false })
  ecommerce?: boolean;

  @IsObject()
  @ValidateNested()
  @IsOptional()
  @ApiPropertyOptional()
  socialMedias?: SocialMediasDto;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => YearFoundedDto)
  yearFounded?: YearFoundedDto;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => CountriesCountDto)
  countriesCount?: CountriesCountDto;

  @ApiPropertyOptional({ 
    type: [String], 
    enum: ['0-1M', '1-10M', '10-50M', '50-100M', '100-500M', '500-1000M', '>1000M'] 
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  revenues?: Array<'0-1M' | '1-10M' | '10-50M' | '50-100M' | '100-500M' | '500-1000M' | '>1000M'>;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => EmployeeCountDto)
  employeeCountOcean?: EmployeeCountDto;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => WebTrafficVisitsDto)
  webTrafficVisits?: WebTrafficVisitsDto;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => MobileAppsDto)
  mobileApps?: MobileAppsDto;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => GeolocationDto)
  headquarterGeolocation?: GeolocationDto;


  geolocation?: GeolocationDto;

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => LocationsCountDto)
  locationsCount?: LocationsCountDto;

  @ApiPropertyOptional({ type: [DepartmentSizeDto] })
  @IsArray()
  @IsObject({ each: true })
  @IsOptional()
  @Type(() => DepartmentSizeDto)
  departmentSizes?: DepartmentSizeDto[];

  @ApiPropertyOptional()
  @ValidateNested()
  @IsOptional()
  @Type(() => KeywordsDto)
  keywords?: KeywordsDto;

  @ApiPropertyOptional({ type: [StateDto] })
  @IsArray()
  @IsObject({ each: true })
  @IsOptional()
  @Type(() => StateDto)
  states?: StateDto[];

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => EmployeeCountDto)
  employeeCountLinkedin?: EmployeeCountDto;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  countries?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  primaryCountries?: string[];

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => IndustriesDto)
  industries?: IndustriesDto;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  excludeIndustries?: string[];

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => IndustryCategoriesDto)
  industryCategories?: IndustryCategoriesDto;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  excludeIndustryCategories?: string[];

  @ApiPropertyOptional()
  @IsObject()
  @ValidateNested()
  @IsOptional()
  @Type(() => TechnologiesDto)
  technologies?: TechnologiesDto;

  @ApiPropertyOptional({ 
    type: [String],
    enum: ['companySize', 'countries', 'departmentSizes', 'description', 'emails', 'faxes', 'impressum', 'industries', 'industryCategories', 'keywords', 'legalName', 'locations', 'logo', 'medias', 'mobileApps', 'name', 'phones', 'primaryCountry', 'revenue', 'rootUrl', 'technologies', 'technologyCategories', 'webTraffic', 'yearFounded']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  fieldsExist?: Array<'companySize' | 'countries' | 'departmentSizes' | 'description' | 'emails' | 'faxes' | 'impressum' | 'industries' | 'industryCategories' | 'keywords' | 'legalName' | 'locations' | 'logo' | 'medias' | 'mobileApps' | 'name' | 'phones' | 'primaryCountry' | 'revenue' | 'rootUrl' | 'technologies' | 'technologyCategories' | 'webTraffic' | 'yearFounded'>;

  @ApiPropertyOptional({ 
    type: [String],
    enum: ['companySize', 'countries', 'departmentSizes', 'description', 'emails', 'faxes', 'impressum', 'industries', 'industryCategories', 'keywords', 'legalName', 'locations', 'logo', 'medias', 'mobileApps', 'name', 'phones', 'primaryCountry', 'revenue', 'rootUrl', 'technologies', 'technologyCategories', 'webTraffic', 'yearFounded']
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  fieldsNotExist?: Array<'companySize' | 'countries' | 'departmentSizes' | 'description' | 'emails' | 'faxes' | 'impressum' | 'industries' | 'industryCategories' | 'keywords' | 'legalName' | 'locations' | 'logo' | 'medias' | 'mobileApps' | 'name' | 'phones' | 'primaryCountry' | 'revenue' | 'rootUrl' | 'technologies' | 'technologyCategories' | 'webTraffic' | 'yearFounded'>;
}

export class FindLeadsRequestDto {
  @IsObject()
  @ApiProperty()
  context: Record<string, unknown>;

  @IsObject()
  @ValidateNested()
  @ApiProperty()
  peopleFilters: PeopleFiltersDto;

  @IsObject()
  @ValidateNested()
  @ApiProperty()
  companiesFilters: CompaniesFiltersDto;

  @IsNumber()
  @ApiProperty()
  target: number;
}

