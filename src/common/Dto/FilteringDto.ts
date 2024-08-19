import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNumber } from 'class-validator';

export class FilteringDto {
  @ApiProperty({
    type: 'number',
    example: '1',
    description: 'It must be an id of warehouse',
  })
  @Transform(({ value }) => Number(value))
  @IsNumber({ maxDecimalPlaces: 0 })
  warehouseId: number;
}
