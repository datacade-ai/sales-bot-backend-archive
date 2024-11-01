import { IsEmail, IsEnum, IsNotEmpty, IsString } from "class-validator";
import { Roles } from "src/common/db/seeds/utils/enums";

export class BaseInviteDto {
    @IsNotEmpty()
    @IsString()
    @IsEmail()
    email: string;

    @IsEnum(Roles)
    @IsNotEmpty()
    role:Roles
}

export class UserInviteDto extends BaseInviteDto {
    organizationId?: number;
}