import { IsString, IsArray, ArrayNotEmpty } from 'class-validator';
import { Type } from 'class-transformer';

export class GetCompaniesCountDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @Type(() => String)
  organization_locations: string[];

  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  @Type(() => String)
  q_organization_keyword_tags: string[];
}
