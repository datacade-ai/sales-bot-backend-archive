import { Type } from "class-transformer";
import { IsNotEmpty, ValidateNested } from "class-validator";
import { UserDto } from "./create-user.dto";
import { CreateOrganizationDto } from "src/modules/organization/dto/create-organization.dto";

export class CreateOwnerDto {
    @IsNotEmpty()
    @ValidateNested()
    @Type(() => UserDto)
    user:UserDto

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => CreateOrganizationDto)
    organization:CreateOrganizationDto
}
