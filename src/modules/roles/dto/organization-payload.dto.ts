import { IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class OrganizationPayloadDto {
  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  organizationId: number;

  @ApiProperty()
  @IsNumber()
  @IsNotEmpty()
  role: number;
}
