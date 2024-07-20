import { IsNotEmpty } from "class-validator";
import { History } from "../entities/history.entity";
import { DeepPartial } from "typeorm";

export class InputHistoryDto {
    
    @IsNotEmpty()
    emailAddress: string;

    @IsNotEmpty()
    historyId: number;
}

export class CreateHistoryDto implements Partial<History> {
    @IsNotEmpty()
    historyId: number;

    @IsNotEmpty()
    mailboxAccountId: number;
}