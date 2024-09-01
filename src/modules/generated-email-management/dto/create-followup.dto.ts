import { IsBoolean, IsNumber, IsString } from "class-validator";
import { CustomQueryRunner } from "src/db-transaction-manager/queryRunner.service";


export class RequestCreateFollowupDto {
    @IsNumber()
    generatedMessageId?: number;
    
    @IsString()
    body: string;
    
    @IsNumber()
    order: number;

    queryRunner?: CustomQueryRunner
}