import { IsString, IsNumber, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from './action.enum';
import {Tables} from './tables.enum'
import { Condition } from './condition.enum';
export class CreateAttributeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  action: Action;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  subject: Tables;

  @ApiProperty()
  @IsString()
  conditions?: Record<string, string>;

  @ApiProperty()
  @IsNumber()
  roleId: number;
}
