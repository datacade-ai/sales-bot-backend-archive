import { Type } from "class-transformer";
import { IsArray, IsEnum, IsNumber, IsOptional, IsString, ValidateNested } from "class-validator";

export enum NodeType {
    LINKEDIN_MESSAGE = "linkedin_message",
    LINKEDIN_CONNECTION = "linkedin_connection",
    LINKEDIN_INMAIL = "linkedin_inmail",
    LINKEDIN_CONNECTION_WITH_MESSAGE = "linkedin_connection_with_message",
    EMAIL = "email"
}

export class NodeDto{
    @IsString()
    uniqueId: string;

    @IsEnum(NodeType)
    type: NodeType;

    @IsNumber()
    waitTime: number;

    @IsString()
    @IsOptional()
    onSuccessId: string;

    @IsString()
    @IsOptional()
    onFailureId: string;

    onFailure: NodeDto;
    onSuccess: NodeDto;
}

export class WorkflowDto{
    @IsString()
    startNodeId: string;

    @IsArray()
    @ValidateNested({each:true})
    @Type(()=>NodeDto)
    nodes: NodeDto[];
}

