import { IsString, IsNumber, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Action } from './action.enum';
import {ApiPaths} from './paths.enum'
import { Attribute } from '../entities/attribute.entity';

export class CreateAttributeDto implements Partial<Attribute> {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  action: Action;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  subject: ApiPaths;

  @ApiProperty()
  @IsString()
  conditions?: Record<string, string>;

  @ApiProperty()
  @IsNumber()
  roleId: number;

  @ApiProperty()
  @IsNumber()
  isFrontend: boolean;
}
