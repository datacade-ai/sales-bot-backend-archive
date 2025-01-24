import { IsNotEmpty, IsEnum, ValidateNested } from "class-validator";
import { ContentType } from "../entities/content.entity";
import { Type } from "class-transformer";

export class Content {
    @IsNotEmpty()
    @IsEnum(ContentType)
    type: ContentType;

    @IsNotEmpty()
    body: string;

    @IsNotEmpty()
    subject: string;

    @IsNotEmpty()
    order: number;
}

export class Context{
    @IsNotEmpty()
    organizationLeadId: number;

    @IsNotEmpty()
    userOrganizationId: number;
}

export class CreateContentRequest {
    @IsNotEmpty()
    contents: Content[];

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => Context)
    context: Context;
}