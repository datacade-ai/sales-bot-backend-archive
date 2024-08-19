import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber, IsOptional } from 'class-validator';

export class BaseFilteringDto {
  @ApiProperty({
    description: 'Enter the id of site',
  })
  @Transform(({ value }) => Number(value))
  @IsNumber({ maxDecimalPlaces: 0 })
  siteId: number;

  @ApiProperty({
    description: 'Enter the id of warehouse',
  })
  @Transform(({ value }) => Number(value))
  @IsNumber({ maxDecimalPlaces: 0 })
  warehouseId: number;
}
