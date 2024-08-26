import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsDate, IsOptional } from 'class-validator';

export class DateRangeDto {
  @ApiPropertyOptional({
    type: 'string',
    example: '2022-11-25',
    description: `Date format must be YYYY-MM-DD`,
  })
  @IsOptional()
  @Transform(({ value }) => new Date(value))
  @Type(() => Date)
  @IsDate()
  fromDate: Date;

  @ApiPropertyOptional({
    type: 'string',
    example: '2022-11-25',
    description: `Date format must be YYYY-MM-DD`,
  })
  @IsOptional()
  @Transform(({ value }) => new Date(value))
  @Type(() => Date)
  @IsDate()
  toDate: Date;
}
