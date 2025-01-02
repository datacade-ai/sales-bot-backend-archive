import { IsNotEmpty, IsObject, IsString } from "class-validator";

export class CreateLinkedinAccountDto {
    @IsNotEmpty()
    @IsString()
    liAtCookie: string;

    @IsNotEmpty()
    @IsObject()
    browserContext: Record<string, unknown>;

    organizationId: number;

    userOrganizationId: number;

    dailyCapacity: number;
}

