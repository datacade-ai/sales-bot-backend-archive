import { IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class UpdateContentDto {
    @IsNotEmpty()
    @IsNumber()
    contentId: number;

    @IsNotEmpty()
    @IsString()
    @IsOptional()
    body: string;

    @IsNotEmpty()
    @IsString()
    @IsOptional()
    subject: string;
}