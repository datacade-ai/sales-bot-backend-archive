import { IsEnum, IsNotEmpty, IsNumber, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { ErrorEvents } from "src/common/enum/error-events.enum";

export class HandleErrorBody {
    @IsNotEmpty()
    @ValidateNested()
    @Type(() => HandleErrorContext)
    context: HandleErrorContext;

    @IsNotEmpty()
    @IsEnum(ErrorEvents)
    error: ErrorEvents;
}


export class HandleErrorContext {
    @IsNotEmpty()
    @IsNumber()
    organizationLeadId:number;
}