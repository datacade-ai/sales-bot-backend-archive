import { Type } from "class-transformer";
import { IsArray, IsNotEmpty, IsObject, IsString, ValidateNested } from "class-validator";
import { EmailInstructions } from "src/modules/campaign-v2/entities/campaign.enum";


export class ApproachDto{
    @IsNotEmpty()
    @IsString()
    tone: string;

    @IsNotEmpty()
    @IsString()
    personality: string;

    @IsNotEmpty()
    @IsString()
    language: string;
}


export class GenerateContentDto {
    @IsNotEmpty()
    @IsArray()
    @ValidateNested({each: true})
    @Type(() => EmailInstructions)
    context: {instructions: EmailInstructions[], organizationLeadId: number, userOrganizationId: number};

    @IsNotEmpty()
    @IsString()
    organization_name: string;

    @IsNotEmpty()
    @IsString()
    recipient_employee_name: string;

    @IsNotEmpty()
    @IsString()
    recipient_employee_title: string;

    @IsNotEmpty()
    @IsString()
    product_service_name: string;

    @IsNotEmpty()
    @IsString()
    recipient_company_name: string;

    @IsNotEmpty()
    @IsString()
    product_service_description: string;

    @IsNotEmpty()
    @IsString()
    product_service: string;

    @IsNotEmpty()
    @IsString()
    pain_point: string;

    @IsNotEmpty()
    @IsString()
    key_feature: string;

    @IsNotEmpty()
    @IsString()
    proof_point: string;

    research: string;

    @IsNotEmpty()
    @IsObject()
    @ValidateNested({each: true})
    @Type(() => ApproachDto)
    approach: ApproachDto
}