import { Roles } from "src/common/db/seeds/utils/enums";
import { PersonInfoDto, UserSignupDto } from "src/modules/ai-communication/dto/user-signup.dto";


class PersonInfoResponseDto extends PersonInfoDto {
    email:string
}
export class ValidatedInviteDto extends UserSignupDto {
    role:Roles
    personInfo:PersonInfoResponseDto
}
