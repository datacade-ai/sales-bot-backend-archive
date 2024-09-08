import { IsNumber, IsNotEmpty, IsString } from "class-validator";

export class AddSignatureDto {
    
    @IsNumber()
    @IsNotEmpty()
    mailboxId:number;

    @IsString()
    @IsNotEmpty()
    signature:string;
}