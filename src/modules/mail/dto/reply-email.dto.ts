import { IsNotEmpty, IsString } from "class-validator";

export class ReplyEmailDto {
    @IsNotEmpty()
    @IsString()
    threadId: string;

    @IsNotEmpty()
    @IsString()
    reply: string;
}