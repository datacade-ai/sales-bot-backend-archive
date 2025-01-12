import { Type } from 'class-transformer';
import { IsArray, IsNumber, IsObject, IsString, ValidateNested, IsNotEmpty, IsBoolean } from 'class-validator';

export class ResearchQuestion {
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
  @IsString()
  @IsNotEmpty()
  research_report: string;

  @IsObject()
  @ValidateNested()
  @Type(() => Context)
  context: Context;
}
