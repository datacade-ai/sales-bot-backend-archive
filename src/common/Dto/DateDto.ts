import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsDate,
  IsNumber,
  IsOptional,
  IsPositive,
  MaxDate,
} from 'class-validator';
export class FromDateDto {
  @ApiProperty({
    type: 'string',
    example: '2022-11-25',
    description: `Date format must be YYYY-MM-DD`,
  })
  @Transform(({ value }) => new Date(value))
  @Type(() => Date)
  @IsDate()
  readonly fromDate: Date;
}
export class ToDateDto {
  @ApiProperty({
    type: 'string',
    example: '2022-11-25',
    description: `Date format must be YYYY-MM-DD`,
  })
  @Transform(({ value }) => new Date(value))
  @Type(() => Date)
  @IsDate()
  @MaxDate(new Date())
  readonly toDate: Date;
}
export class PageDto {
  @ApiPropertyOptional({
    type: 'number',
    description: `Optional- Default will be used if not provided`,
  })
  @IsOptional()
  @Transform(({ value }) =>  Number.parseInt(value))
  @IsNumber()
  @IsPositive()
  page: number;
}
export class LimitDto {
  @ApiPropertyOptional({
    type: 'number',
    description: `Optional- Default will be used if not provided`,
  })
  @IsOptional()
  @Transform(({ value }) =>  Number.parseInt(value))
  @IsNumber()
  @IsPositive()
  limit: number;
}
export class DateRangeDto {
  readonly fromDate: FromDateDto;
  readonly toDate: ToDateDto;
}
export class DateRangePageDto {
  readonly fromDate: FromDateDto;
  readonly toDate: ToDateDto;
  readonly page: PageDto;
}
export class DateRangePageLimitDto {
  readonly fromDate: FromDateDto;
  readonly toDate: ToDateDto;
  readonly page: PageDto;
  readonly limit: LimitDto;
}
