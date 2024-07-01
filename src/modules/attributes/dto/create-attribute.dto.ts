import { IsString, IsNumber, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from './action.enum';
import {Tabels} from './tables.enum'

export class CreateAttributeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  action: Action;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  subject: Tabels;

  @ApiProperty()
  @IsString()
  conditions?: string;

  @ApiProperty()
  @IsNumber()
  roleId: number;
}
