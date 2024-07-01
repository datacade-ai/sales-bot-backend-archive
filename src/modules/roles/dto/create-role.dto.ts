import { IsArray, IsNotEmpty, IsNumber, IsString, IsUUID } from 'class-validator';

export class CreateRoleDto {
  @IsNotEmpty()
  @IsUUID()
  userId: number;

  @IsNotEmpty()
  @IsUUID()
  organizationId: number;

  @IsNotEmpty()
  @IsNumber()
  roleId: number;
}
