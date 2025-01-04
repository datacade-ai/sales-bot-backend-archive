import { IsString, IsNotEmpty } from "class-validator";

export class AddWhatsappDto {
  @IsString()
  @IsNotEmpty()
  whatsappPhoneNumber: string;
}       