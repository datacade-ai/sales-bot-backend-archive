import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsObject, IsString, ValidateNested, ArrayMinSize, IsNotEmpty, IsBoolean } from 'class-validator';

class ResearchQuestion {
  @IsString()
  @IsNotEmpty()
  question: string;

  @IsString()
  @IsNotEmpty()
  answer: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Source)
  sources: Source[];
}

class Source {
  @IsString()
  @IsNotEmpty()
  url: string;

  @IsString()
  @IsNotEmpty()
  reason: string;

  @IsBoolean()
  is_relevant: boolean;
}

class Context {
  @IsNumber()
  @IsNotEmpty()
  organizationLeadId: number;
}

export class SaveResearchBodyDto {
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => ResearchQuestion)
  basic_info: ResearchQuestion[];

  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => ResearchQuestion)
  research_results: ResearchQuestion[];

  @IsObject()
  @ValidateNested()
  @Type(() => Context)
  context: Context;
}
